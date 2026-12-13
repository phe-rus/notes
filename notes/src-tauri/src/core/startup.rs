//! Deciding what the app opens at launch (spec 0003, AC-1 and AC-6): the first
//! run makes a notebook with no prompt, a later run opens it with the key from
//! the keychain, and a missing key is never answered by making a new one.

use std::fs;
use std::path::{Path, PathBuf};

use serde::{Deserialize, Serialize};

use crate::core::crypto::keystore::{KeyStore, KeyStoreError};
use crate::core::crypto::recovery::{self, parse_phrase, Phrase};
use crate::core::crypto::{random_hex_id, MasterKey};
use crate::core::notebook::{
    create_notebook_with_id, has_notebook, notebook_id_at, open_notebook, read_recovery_slot,
    Notebook,
};
use crate::error::Error;

const CONFIG_FILE: &str = "config.json";
// Resolve the default notebook afresh: iOS can move its container on update.
const DEFAULT_NOTEBOOK: &str = ".";

/// Why the notebook stays shut. Each has a way out in the UI; none of them
/// writes anything.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum LockReason {
    /// The keychain could not be reached: retry.
    KeychainUnavailable,
    /// The notebook is there and the keychain holds no key for it.
    NoKey,
    /// The key in the keychain is not this notebook's.
    WrongKey,
    /// This device had a notebook here and the folder is gone.
    NotebookMissing,
    /// `notebook.json` is there but cannot be read.
    HeaderDamaged,
    /// The notebook opened but its folder could not be read or written.
    Unreadable,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(tag = "state", rename_all = "snake_case")]
pub enum Status {
    Unlocked,
    Locked {
        #[serde(rename = "lockReason")]
        reason: LockReason,
    },
}

/// Per device settings, kept outside the notebook. Never holds a secret.
#[derive(Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Config {
    notebook_path: Option<PathBuf>,
}

fn read_config(dir: &Path) -> Config {
    fs::read(dir.join(CONFIG_FILE))
        .ok()
        .and_then(|bytes| serde_json::from_slice(&bytes).ok())
        .unwrap_or_default()
}

fn write_config(dir: &Path, config: &Config) -> Result<(), Error> {
    fs::create_dir_all(dir)?;
    let json = serde_json::to_vec_pretty(config).map_err(|error| Error::Io(error.to_string()))?;
    let pending = dir.join("config.json.pending");
    fs::write(&pending, json)?;
    fs::rename(pending, dir.join(CONFIG_FILE))?;

    Ok(())
}

pub fn move_legacy_default(
    config_dir: &Path,
    legacy: &Path,
    destination: &Path,
) -> Result<(), Error> {
    let mut config = read_config(config_dir);
    if legacy == destination || !has_notebook(legacy) {
        return Ok(());
    }
    if config.notebook_path.is_some()
        && config.notebook_path.as_deref() != Some(legacy)
        && config.notebook_path.as_deref() != Some(destination)
        && config.notebook_path.as_deref() != Some(Path::new(DEFAULT_NOTEBOOK))
        && !config
            .notebook_path
            .as_deref()
            .is_some_and(|saved| !saved.exists() && moved_container_default(saved, legacy))
    {
        return Ok(());
    }
    if destination.exists() {
        return Err(Error::Preview(
            "The notebook remains in its previous folder because the destination already exists."
                .into(),
        ));
    }
    if let Some(parent) = destination.parent() {
        fs::create_dir_all(parent)?;
    }
    // Persist first so an interrupted move resumes on the next launch.
    config.notebook_path = Some(destination.to_path_buf());
    write_config(config_dir, &config)?;
    if let Err(error) = fs::rename(legacy, destination) {
        config.notebook_path = Some(legacy.to_path_buf());
        write_config(config_dir, &config)?;
        return Err(error.into());
    }

    Ok(())
}

fn lock_for(error: KeyStoreError) -> LockReason {
    match error {
        KeyStoreError::Missing => LockReason::NoKey,
        KeyStoreError::Unavailable => LockReason::KeychainUnavailable,
    }
}

/// Where this device's notebook is, whether this is the first run, and the config.
fn locate(config_dir: &Path, default_root: &Path) -> (Config, PathBuf, bool) {
    let config = read_config(config_dir);
    let first_run = config.notebook_path.is_none();
    let mut root = config
        .notebook_path
        .clone()
        .unwrap_or_else(|| default_root.to_path_buf());

    if root == Path::new(DEFAULT_NOTEBOOK)
        || (!root.exists()
            && has_notebook(default_root)
            && moved_container_default(&root, default_root))
    {
        root = default_root.to_path_buf();
    }

    (config, root, first_run)
}

/// Match the unchanged path inside an iOS device or simulator container.
/// The caller requires a notebook at the new default before rebasing anything.
fn moved_container_default(saved: &Path, current: &Path) -> bool {
    fn relative(path: &Path) -> Option<&Path> {
        if !path.is_absolute() {
            return None;
        }
        let container = path.ancestors().find(|ancestor| {
            ancestor
                .parent()
                .is_some_and(|parent| parent.ends_with("Containers/Data/Application"))
        })?;
        let suffix = path.strip_prefix(container).ok()?;
        if suffix
            .components()
            .any(|part| !matches!(part, std::path::Component::Normal(_)))
        {
            return None;
        }
        Some(suffix)
    }

    matches!((relative(saved), relative(current)), (Some(a), Some(b)) if a == b)
}

fn remember_root(config: &mut Config, root: &Path, default_root: &Path) -> bool {
    let saved = if root == default_root {
        PathBuf::from(DEFAULT_NOTEBOOK)
    } else {
        root.to_path_buf()
    };
    if config.notebook_path.as_ref() == Some(&saved) {
        return false;
    }
    config.notebook_path = Some(saved);
    true
}

/// Opens this device's notebook. With no notebook ever opened here, one is made
/// in `default_root`: key into the keychain first, `notebook.json` last, so a
/// crash midway leaves nothing that looks like a notebook.
pub fn open(
    config_dir: &Path,
    default_root: &Path,
    keys: &dyn KeyStore,
) -> Result<Notebook, LockReason> {
    let (mut config, root, first_run) = locate(config_dir, default_root);

    let notebook = if has_notebook(&root) {
        let id = notebook_id_at(&root).map_err(|_| LockReason::HeaderDamaged)?;
        let key = keys.load(&id).map_err(lock_for)?;
        open_notebook(&root, key).map_err(|error| match error {
            Error::WrongKey => LockReason::WrongKey,
            _ => LockReason::HeaderDamaged,
        })?
    } else if first_run {
        let id = random_hex_id().map_err(|_| LockReason::Unreadable)?;
        let key = MasterKey::generate().map_err(|_| LockReason::Unreadable)?;
        keys.store(&id, &key).map_err(lock_for)?;
        fs::create_dir_all(&root).map_err(|_| LockReason::Unreadable)?;
        create_notebook_with_id(&root, key, id).map_err(|_| LockReason::Unreadable)?
    } else {
        return Err(LockReason::NotebookMissing);
    };

    if remember_root(&mut config, &root, default_root) {
        write_config(config_dir, &config).map_err(|_| LockReason::Unreadable)?;
    }

    Ok(notebook)
}

/// Opens the notebook with typed recovery words: five words that unwrap the key
/// from the recovery slot, or the 24 word phrase that is the key. The words are
/// checked against the notebook before the key is put in this device's keychain,
/// so wrong words change nothing.
pub fn restore(
    config_dir: &Path,
    default_root: &Path,
    phrase: &str,
    keys: &dyn KeyStore,
) -> Result<Notebook, Error> {
    let (mut config, root, _) = locate(config_dir, default_root);
    if !has_notebook(&root) {
        return Err(Error::NotANotebook);
    }
    let id = notebook_id_at(&root)?;
    let key = match parse_phrase(phrase)? {
        Phrase::Five(words) => {
            let slot = read_recovery_slot(&root)?.ok_or(Error::NoRecoverySlot)?;
            recovery::unwrap(&slot, &id, &words)?
        }
        Phrase::TwentyFour(key) => key,
    };
    let for_keychain = MasterKey::from_bytes(*key.as_bytes());
    let notebook = open_notebook(&root, key).map_err(|error| match error {
        Error::WrongKey => Error::WrongPhrase,
        other => other,
    })?;
    keys.store(&id, &for_keychain)
        .map_err(|_| Error::KeychainUnavailable)?;
    if remember_root(&mut config, &root, default_root) {
        write_config(config_dir, &config)?;
    }

    Ok(notebook)
}
