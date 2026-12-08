//! Compressed history is separate from the current snapshot and sealed to its note.
use std::fs;
use std::io::{Read, Write};

use flate2::{read::GzDecoder, write::GzEncoder, Compression};
use serde::{Deserialize, Serialize};

use crate::core::crypto::random_hex_id;
use crate::core::model::{now, HistoryCursor};
use crate::core::notebook::{valid_id, FileKind, Notebook, Sealer};
use crate::error::Error;

const SETTINGS_ID: &str = "00000000000000000000000000000000";
const MAX_PLAIN: u64 = 64 * 1024 * 1024;

#[derive(Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct HistoryPolicy {
    pub interval_minutes: u64,
    pub retention_days: u64,
    pub max_versions: usize,
    pub budget_mb: u64,
}

impl Default for HistoryPolicy {
    fn default() -> Self {
        Self {
            interval_minutes: 5,
            retention_days: 30,
            max_versions: 100,
            budget_mb: 100,
        }
    }
}

impl HistoryPolicy {
    pub fn validate(&self) -> Result<(), Error> {
        if !(1..=60).contains(&self.interval_minutes)
            || !(1..=3650).contains(&self.retention_days)
            || !(1..=10000).contains(&self.max_versions)
            || !(1..=10240).contains(&self.budget_mb)
        {
            return Err(Error::Io(
                "Choose history limits within the displayed ranges.".into(),
            ));
        }
        Ok(())
    }
}

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Version {
    pub id: String,
    pub captured_at: u64,
    pub kept: bool,
    pub label: String,
    pub name: String,
    pub text: String,
    pub body: String,
    #[serde(default)]
    pub history: Option<HistoryCursor>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct VersionSummary {
    pub id: String,
    pub captured_at: u64,
    pub kept: bool,
    pub label: String,
    pub name: String,
    pub bytes: u64,
    pub damaged: bool,
    pub history: Option<HistoryCursor>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct StorageUsage {
    pub notes: u64,
    pub history: u64,
    pub attachments: u64,
    pub readable: u64,
}

/// Bytes under a folder, counting only (or leaving out) the `.history` files.
fn dir_bytes(path: &std::path::Path, only_history: Option<bool>) -> u64 {
    let Ok(entries) = fs::read_dir(path) else {
        return 0;
    };
    entries
        .flatten()
        .map(|entry| {
            let p = entry.path();
            let Ok(meta) = entry.metadata() else { return 0 };
            if meta.is_dir() {
                return dir_bytes(&p, only_history);
            }
            let is_history = p.extension().and_then(|v| v.to_str()) == Some("history");
            match only_history {
                Some(want) if want != is_history => 0,
                _ => meta.len(),
            }
        })
        .sum()
}

impl Notebook {
    /// What the notebook takes on this device, split the way a person thinks of it.
    pub fn storage_usage(&self) -> StorageUsage {
        let sealed = self.root.join(".notes");
        StorageUsage {
            notes: dir_bytes(&sealed.join("docs"), Some(false)),
            history: dir_bytes(&sealed.join("docs"), Some(true)),
            attachments: dir_bytes(&sealed.join("blobs"), None),
            readable: dir_bytes(&self.root, None).saturating_sub(dir_bytes(&sealed, None)),
        }
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct HistoryUsage {
    pub bytes: u64,
    pub versions: usize,
    pub kept: usize,
}

impl Notebook {
    pub fn history_policy(&self) -> Result<HistoryPolicy, Error> {
        let path = self.doc_dir(SETTINGS_ID).join("history-policy.bin");
        if !path.exists() {
            return Ok(HistoryPolicy::default());
        }
        let (_, bytes) = self.sealer().open(SETTINGS_ID, &fs::read(path)?)?;
        let policy: HistoryPolicy = serde_json::from_slice(&bytes).map_err(|_| Error::Damaged)?;
        policy.validate()?;
        Ok(policy)
    }

    pub fn set_history_policy(&self, policy: &HistoryPolicy) -> Result<(), Error> {
        policy.validate()?;
        let bytes = serde_json::to_vec(policy).map_err(|_| Error::Seal)?;
        let sealed = self
            .sealer()
            .seal(FileKind::Snapshot, SETTINGS_ID, &bytes)?;
        self.write_atomic(
            &self.doc_dir(SETTINGS_ID).join("history-policy.bin"),
            &sealed,
        )
    }

    fn history_path(&self, id: &str, version_id: &str) -> Result<std::path::PathBuf, Error> {
        if !valid_id(id) || !valid_id(version_id) || self.is_tombstoned(id) {
            return Err(Error::NotFound);
        }
        Ok(self.doc_dir(id).join(format!("{version_id}.history")))
    }

    pub fn read_version(&self, id: &str, version_id: &str) -> Result<Version, Error> {
        let file = fs::read(self.history_path(id, version_id)?)?;
        let (kind, bytes) = self.sealer().open(id, &file)?;
        if kind != FileKind::Snapshot {
            return Err(Error::Damaged);
        }
        let mut plain = Vec::new();
        GzDecoder::new(bytes.as_slice())
            .take(MAX_PLAIN + 1)
            .read_to_end(&mut plain)?;
        if plain.len() as u64 > MAX_PLAIN {
            return Err(Error::TooLarge);
        }
        let version: Version = serde_json::from_slice(&plain).map_err(|_| Error::Damaged)?;
        if version.id != version_id {
            return Err(Error::Damaged);
        }
        Ok(version)
    }

    pub fn write_version(&self, id: &str, version: &Version) -> Result<(), Error> {
        let path = self.history_path(id, &version.id)?;
        let bytes = serde_json::to_vec(version).map_err(|_| Error::Seal)?;
        if bytes.len() as u64 > MAX_PLAIN {
            return Err(Error::TooLarge);
        }
        let mut encoder = GzEncoder::new(Vec::new(), Compression::fast());
        encoder.write_all(&bytes)?;
        let sealed = self
            .sealer()
            .seal(FileKind::Snapshot, id, &encoder.finish()?)?;
        self.write_atomic(&path, &sealed)
    }

    pub fn capture_version(
        &self,
        id: &str,
        name: &str,
        body: &str,
        text: &str,
        label: &str,
        kept: bool,
        cursor: &HistoryCursor,
    ) -> Result<Version, Error> {
        let mut history = cursor.clone();
        if history.parent_id.is_none() && history.branch_id.is_empty() {
            history.parent_id = self
                .list_versions(id)?
                .first()
                .map(|version| version.id.clone());
        }
        let version = Version {
            id: random_hex_id()?,
            captured_at: now(),
            kept,
            label: label.trim().chars().take(120).collect(),
            name: name.into(),
            body: body.into(),
            text: text.into(),
            history: Some(history),
        };
        self.write_version(id, &version)?;
        Ok(version)
    }

    pub fn list_versions(&self, id: &str) -> Result<Vec<VersionSummary>, Error> {
        if !valid_id(id) || self.is_tombstoned(id) {
            return Err(Error::NotFound);
        }
        let mut versions = Vec::new();
        let dir = self.doc_dir(id);
        if !dir.exists() {
            return Ok(versions);
        }
        for entry in fs::read_dir(dir)? {
            let path = entry?.path();
            if path.extension().and_then(|v| v.to_str()) != Some("history") {
                continue;
            }
            let Some(version_id) = path.file_stem().and_then(|v| v.to_str()) else {
                continue;
            };
            if !valid_id(version_id) {
                continue;
            }
            // Damaged versions stay visible and are protected from cleanup.
            let Ok(version) = self.read_version(id, version_id) else {
                versions.push(VersionSummary {
                    id: version_id.into(),
                    captured_at: 0,
                    kept: true,
                    label: "Unreadable version".into(),
                    name: String::new(),
                    bytes: fs::metadata(&path)?.len(),
                    damaged: true,
                    history: None,
                });
                continue;
            };
            versions.push(VersionSummary {
                id: version.id,
                captured_at: version.captured_at,
                kept: version.kept,
                label: version.label,
                name: version.name,
                bytes: fs::metadata(&path)?.len(),
                damaged: false,
                history: version.history,
            });
        }
        versions.sort_by(|a, b| (b.captured_at, &b.id).cmp(&(a.captured_at, &a.id)));
        Ok(versions)
    }

    pub fn history_usage(&self) -> Result<HistoryUsage, Error> {
        let mut usage = HistoryUsage {
            bytes: 0,
            versions: 0,
            kept: 0,
        };
        for id in self.note_ids()? {
            if self.is_tombstoned(&id) {
                continue;
            }
            for entry in fs::read_dir(self.doc_dir(&id))? {
                let path = entry?.path();
                if path.extension().and_then(|v| v.to_str()) == Some("history") {
                    usage.bytes += fs::metadata(path)?.len();
                }
            }
            for version in self.list_versions(&id)? {
                usage.versions += 1;
                usage.kept += usize::from(version.kept);
            }
        }
        Ok(usage)
    }

    pub fn clean_history(&self, policy: &HistoryPolicy) -> Result<usize, Error> {
        if self.read_only() {
            return Err(Error::ReadOnly);
        }
        let mut deleted = 0;
        let mut remaining = Vec::new();
        let cutoff = now().saturating_sub(policy.retention_days * 86_400_000);
        for id in self.note_ids()? {
            if self.is_tombstoned(&id) {
                continue;
            }
            for (index, version) in self
                .list_versions(&id)?
                .into_iter()
                .filter(|v| !v.kept)
                .enumerate()
            {
                if index >= policy.max_versions || version.captured_at < cutoff {
                    fs::remove_file(self.history_path(&id, &version.id)?)?;
                    deleted += 1;
                } else {
                    remaining.push((id.clone(), version));
                }
            }
        }
        remaining.sort_by_key(|(_, v)| v.captured_at);
        let mut bytes: u64 = remaining.iter().map(|(_, v)| v.bytes).sum();
        for (id, version) in remaining {
            if bytes <= policy.budget_mb * 1024 * 1024 {
                break;
            }
            fs::remove_file(self.history_path(&id, &version.id)?)?;
            bytes = bytes.saturating_sub(version.bytes);
            deleted += 1;
        }
        Ok(deleted)
    }
}
