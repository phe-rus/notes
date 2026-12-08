use super::artifact::unlocked;
use crate::{error::Error, state::AppState};
use tauri::State;

#[tauri::command]
pub fn notebook_private(state: State<AppState>) -> Result<bool, Error> {
    Ok(unlocked(&state)?.private())
}

#[tauri::command]
pub fn set_notebook_private(state: State<AppState>, private: bool) -> Result<(), Error> {
    unlocked(&state)?.set_private(private)
}

#[tauri::command]
pub fn set_artifact_sensitive(
    state: State<AppState>,
    id: String,
    sensitive: bool,
) -> Result<crate::core::model::Artifact, Error> {
    let mut artifacts = unlocked(&state)?;
    let saved = artifacts.set_sensitive(&id, sensitive)?;
    artifacts.sync_mirror();
    Ok(saved.listed())
}
