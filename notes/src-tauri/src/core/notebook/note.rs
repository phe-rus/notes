//! One note's files inside `docs/<aa>/<id>/` (spec 0002, build step 3).
//!
//! Interim, until cross device merge is built: the editor's state is its Lexical
//! JSON, which cannot merge, so a note is a single sealed snapshot and a save
//! replaces it. The file name, envelope and directory are the final ones, so the
//! move to Yjs only changes what the bytes mean and adds update files beside them.

use std::fs;
use std::path::Path;
use std::time::SystemTime;

use crate::core::crypto::random_hex_id;
use crate::core::notebook::{FileKind, Notebook, Sealer};
use crate::error::Error;

const SNAPSHOT_EXT: &str = "snap";

/// Ids become path parts, so only the 32 lowercase hex shape is let through.
pub(crate) fn valid_id(id: &str) -> bool {
    id.len() == 32
        && id
            .bytes()
            .all(|byte| matches!(byte, b'0'..=b'9' | b'a'..=b'f'))
}

impl Notebook {
    /// A new note id. Nothing is written until the first save.
    pub fn create_note(&self) -> Result<String, Error> {
        if self.read_only() {
            return Err(Error::ReadOnly);
        }

        random_hex_id()
    }

    /// Seals `state` as the note's snapshot, named by the keyed hash of the state.
    /// The older snapshot goes only after the new one is on disk.
    pub fn save_snapshot(&self, id: &str, state: &[u8]) -> Result<(), Error> {
        if !valid_id(id) {
            return Err(Error::NotFound);
        }
        if self.is_tombstoned(id) {
            return Err(Error::Tombstoned);
        }
        let name = self
            .sealer()
            .key()
            .name_hash(self.sealer().notebook_id(), state);
        let dir = self.doc_dir(id);
        let path = dir.join(format!("{name}.{SNAPSHOT_EXT}"));
        let file = self.sealer().seal(FileKind::Snapshot, id, state)?;
        self.write_atomic(&path, &file)?;
        for old in snapshots(&dir)? {
            if old != path {
                let _ = fs::remove_file(old);
            }
        }

        Ok(())
    }

    /// The note's state as last saved, read back from disk and opened. A snapshot
    /// that does not open is skipped; with none left the note is `Damaged`.
    pub fn load_snapshot(&self, id: &str) -> Result<Option<Vec<u8>>, Error> {
        if !valid_id(id) {
            return Err(Error::NotFound);
        }
        let dir = self.doc_dir(id);
        if !dir.exists() {
            return Ok(None);
        }
        let mut found: Vec<(SystemTime, Vec<u8>)> = Vec::new();
        let mut unreadable = false;
        for path in snapshots(&dir)? {
            let opened = fs::read(&path)
                .map_err(Error::from)
                .and_then(|file| self.sealer().open(id, &file));
            match opened {
                Ok((FileKind::Snapshot, state)) => {
                    let when = fs::metadata(&path)
                        .and_then(|meta| meta.modified())
                        .unwrap_or(SystemTime::UNIX_EPOCH);
                    found.push((when, state));
                }
                _ => unreadable = true,
            }
        }
        found.sort_by_key(|(when, _)| *when);
        match found.pop() {
            Some((_, state)) => Ok(Some(state)),
            None if unreadable => Err(Error::Damaged),
            None => Ok(None),
        }
    }
}

fn snapshots(dir: &Path) -> Result<Vec<std::path::PathBuf>, Error> {
    let mut paths = Vec::new();
    if !dir.exists() {
        return Ok(paths);
    }
    for entry in fs::read_dir(dir)? {
        let path = entry?.path();
        if path.extension().and_then(|ext| ext.to_str()) == Some(SNAPSHOT_EXT) {
            paths.push(path);
        }
    }

    Ok(paths)
}

impl Notebook {
    /// Every note id that has a directory: how the tree is found again on open.
    /// The settings document (all zeros) is not a note.
    pub fn note_ids(&self) -> Result<Vec<String>, Error> {
        let docs = Some(self.docs_dir());
        let mut ids = Vec::new();
        let Some(docs) = docs.filter(|docs| docs.exists()) else {
            return Ok(ids);
        };
        for shard in fs::read_dir(docs)? {
            for entry in fs::read_dir(shard?.path())? {
                if let Some(id) = entry?.file_name().to_str() {
                    if valid_id(id) && id.bytes().any(|byte| byte != b'0') {
                        ids.push(id.to_owned());
                    }
                }
            }
        }

        Ok(ids)
    }
}

const TOMBSTONE: &str = "tombstone.bin";

impl Notebook {
    /// True when the note was purged: its directory holds a tombstone that opens
    /// and names this very id. A tombstone that fails either test changes nothing.
    pub fn is_tombstoned(&self, id: &str) -> bool {
        if !valid_id(id) {
            return false;
        }
        let Ok(file) = fs::read(self.doc_dir(id).join(TOMBSTONE)) else {
            return false;
        };

        matches!(
            self.sealer().open(id, &file),
            Ok((FileKind::Tombstone, plain)) if plain == id.as_bytes()
        )
    }

    /// Purges a note for good: the sealed tombstone first, then every other file
    /// in its directory. A tombstone is permanent, so the id is never reused.
    pub fn purge(&self, id: &str) -> Result<(), Error> {
        if !valid_id(id) {
            return Err(Error::NotFound);
        }
        let dir = self.doc_dir(id);
        let file = self.sealer().seal(FileKind::Tombstone, id, id.as_bytes())?;
        self.write_atomic(&dir.join(TOMBSTONE), &file)?;

        self.sweep(id)
    }

    /// Deletes everything under a tombstoned id except the tombstone: what a
    /// purge leaves behind, and any file a slow device wrote after it (spec 0002).
    pub fn sweep(&self, id: &str) -> Result<(), Error> {
        if !self.is_tombstoned(id) {
            return Ok(());
        }
        for entry in fs::read_dir(self.doc_dir(id))? {
            let path = entry?.path();
            if path.file_name().and_then(|name| name.to_str()) != Some(TOMBSTONE) {
                let _ = fs::remove_file(path);
            }
        }

        Ok(())
    }
}
