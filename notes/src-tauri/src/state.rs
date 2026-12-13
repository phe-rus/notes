use std::path::PathBuf;
use std::sync::Mutex;

use crate::core::artifacts::Artifacts;
use crate::core::startup::{LockReason, Status};

/// Where this device keeps its config and, on a first run, makes its notebook.
pub struct Places {
    pub config_dir: PathBuf,
    pub default_root: PathBuf,
}

pub struct AppState {
    pub artifacts: Mutex<Artifacts>,
    /// Whether the notebook is open. Nothing is read or written while it is not.
    pub status: Mutex<Status>,
    pub places: Mutex<Option<Places>>,
    pub book_import: Mutex<Option<std::sync::Arc<std::sync::atomic::AtomicBool>>>,
}

impl Default for AppState {
    fn default() -> Self {
        Self {
            artifacts: Mutex::default(),
            status: Mutex::new(Status::Locked {
                reason: LockReason::NotebookMissing,
            }),
            places: Mutex::new(None),
            book_import: Mutex::new(None),
        }
    }
}

/// Locks a mutex, carrying on with its data if an earlier command panicked while holding it, so one panic does not fail every later command.
pub fn held<T>(mutex: &Mutex<T>) -> std::sync::MutexGuard<'_, T> {
    mutex
        .lock()
        .unwrap_or_else(|poisoned| poisoned.into_inner())
}
