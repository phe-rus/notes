use tauri::State;

use crate::core::crypto::keystore::OsKeyStore;
use crate::core::crypto::recovery;
use crate::core::startup::{self, LockReason, Status};
use crate::error::Error;
use crate::state::AppState;

/// Opens the notebook if it is not open yet and records how that went.
pub fn try_open(state: &AppState) -> Status {
    if *state.status.lock().unwrap() == Status::Unlocked {
        return Status::Unlocked;
    }
    let status = match &*state.places.lock().unwrap() {
        None => Status::Locked {
            reason: LockReason::NotebookMissing,
        },
        Some(places) => {
            match startup::open(&places.config_dir, &places.default_root, &OsKeyStore) {
                Ok(notebook) => {
                    let mut artifacts = state.artifacts.lock().unwrap();
                    artifacts.set_mirror(places.config_dir.join("mirror.json"));
                    match artifacts.attach(notebook) {
                        Ok(()) => Status::Unlocked,
                        Err(_) => Status::Locked {
                            reason: LockReason::Unreadable,
                        },
                    }
                }
                Err(reason) => Status::Locked { reason },
            }
        }
    };
    *state.status.lock().unwrap() = status;

    status
}

/// Whether the notebook is open, and if not, why. The UI only ever sees this.
#[tauri::command]
pub fn crypto_status(state: State<AppState>) -> Status {
    *state.status.lock().unwrap()
}

/// Tries the keychain again after it was locked, denied or not running.
#[tauri::command]
pub fn retry_keychain(state: State<AppState>) -> Status {
    try_open(&state)
}

/// Opens a locked notebook with typed recovery words and puts the key back in
/// this device's keychain. Wrong or mistyped words change nothing.
#[tauri::command(async)]
pub fn restore_with_phrase(state: State<AppState>, phrase: String) -> Result<Status, Error> {
    if *state.status.lock().unwrap() == Status::Unlocked {
        return Ok(Status::Unlocked);
    }
    let notebook = match &*state.places.lock().unwrap() {
        None => return Err(Error::NotANotebook),
        Some(places) => startup::restore(
            &places.config_dir,
            &places.default_root,
            &phrase,
            &OsKeyStore,
        )?,
    };
    {
        let mut artifacts = state.artifacts.lock().unwrap();
        if let Some(places) = &*state.places.lock().unwrap() {
            artifacts.set_mirror(places.config_dir.join("mirror.json"));
        }
        artifacts.attach(notebook).map_err(|_| Error::Damaged)?;
    }
    *state.status.lock().unwrap() = Status::Unlocked;

    Ok(Status::Unlocked)
}

/// New recovery words, shown once. The first call makes the recovery slot and
/// every later call replaces it, so the older words stop working. With `advanced`
/// it returns the 24 word phrase instead and changes nothing.
#[tauri::command(async)]
pub fn reveal_recovery_words(state: State<AppState>, advanced: bool) -> Result<Vec<String>, Error> {
    if *state.status.lock().unwrap() != Status::Unlocked {
        return Err(Error::Locked);
    }
    let artifacts = state.artifacts.lock().unwrap();
    let notebook = artifacts.notebook().ok_or(Error::Locked)?;
    if advanced {
        return recovery::to_words24(notebook.sealer().key());
    }
    let words = recovery::generate_words()?;
    let slot = recovery::wrap(notebook.sealer().key(), notebook.id(), &words)?;
    notebook.set_recovery_slot(&slot)?;

    Ok(words)
}

/// Whether recovery words have been made for this notebook.
#[tauri::command]
pub fn has_recovery_words(state: State<AppState>) -> Result<bool, Error> {
    if *state.status.lock().unwrap() != Status::Unlocked {
        return Err(Error::Locked);
    }

    Ok(state
        .artifacts
        .lock()
        .unwrap()
        .notebook()
        .is_some_and(|notebook| notebook.has_recovery_slot()))
}
