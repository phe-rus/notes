use tauri::State;

use crate::core::crypto::keystore::OsKeyStore;
use crate::core::startup::{self, LockReason, Status};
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
                Ok(notebook) => match state.artifacts.lock().unwrap().attach(notebook) {
                    Ok(()) => Status::Unlocked,
                    Err(_) => Status::Locked {
                        reason: LockReason::Unreadable,
                    },
                },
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
