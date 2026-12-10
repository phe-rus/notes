use crate::core::lock::{self, Attempt, LockState};
use crate::{error::Error, state::{AppState, held}};
use tauri::State;

fn dir(state: &State<AppState>) -> Result<std::path::PathBuf, Error> {
    held(&state.places)
        .as_ref()
        .map(|places| places.config_dir.clone())
        .ok_or(Error::Locked)
}

#[tauri::command]
pub fn lock_state(state: State<AppState>) -> Result<LockState, Error> {
    Ok(lock::state(&dir(&state)?))
}

#[tauri::command]
pub async fn set_lock(
    state: State<'_, AppState>,
    kind: String,
    secret: String,
    current: Option<String>,
) -> Result<(), Error> {
    let dir = dir(&state)?;
    tauri::async_runtime::spawn_blocking(move || lock::set(&dir, &kind, &secret, current.as_deref()))
        .await
        .map_err(|e| Error::Io(e.to_string()))?
}

#[tauri::command]
pub async fn check_lock(state: State<'_, AppState>, secret: String) -> Result<Attempt, Error> {
    let dir = dir(&state)?;
    tauri::async_runtime::spawn_blocking(move || lock::attempt(&dir, &secret))
        .await
        .map_err(|e| Error::Io(e.to_string()))
}

#[tauri::command]
pub async fn clear_lock(state: State<'_, AppState>, secret: String) -> Result<(), Error> {
    let dir = dir(&state)?;
    tauri::async_runtime::spawn_blocking(move || lock::clear(&dir, &secret))
        .await
        .map_err(|e| Error::Io(e.to_string()))?
}
