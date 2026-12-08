use super::artifact::unlocked;
use crate::core::model::Artifact;
use crate::core::model::HistoryCursor;
use crate::core::notebook::history::{HistoryPolicy, HistoryUsage, Version, VersionSummary};
use crate::{error::Error, state::AppState};
use tauri::State;

#[tauri::command]
pub fn list_versions(state: State<AppState>, id: String) -> Result<Vec<VersionSummary>, Error> {
    unlocked(&state)?.versions(&id)
}

#[tauri::command]
pub fn read_version(
    state: State<AppState>,
    id: String,
    version_id: String,
) -> Result<Version, Error> {
    unlocked(&state)?.version(&id, &version_id)
}

#[tauri::command]
pub fn keep_version(state: State<AppState>, id: String, label: String) -> Result<(), Error> {
    unlocked(&state)?.keep_version(&id, &label)
}

#[tauri::command]
pub fn set_version_kept(
    state: State<AppState>,
    id: String,
    version_id: String,
    kept: bool,
) -> Result<(), Error> {
    unlocked(&state)?.set_version_kept(&id, &version_id, kept)
}

#[tauri::command]
pub fn restore_version(
    state: State<AppState>,
    id: String,
    version_id: String,
) -> Result<Artifact, Error> {
    let mut items = unlocked(&state)?;
    let restored = items.restore_version(&id, &version_id)?;
    items.sync_mirror();
    Ok(restored)
}

#[tauri::command]
pub fn history_cursor(state: State<AppState>, id: String) -> Result<HistoryCursor, Error> {
    unlocked(&state)?.history_cursor(&id)
}

#[tauri::command]
pub fn branch_version(
    state: State<AppState>,
    id: String,
    version_id: String,
    name: String,
) -> Result<Artifact, Error> {
    let mut items = unlocked(&state)?;
    let branched = items.branch_version(&id, &version_id, &name)?;
    items.sync_mirror();
    Ok(branched)
}

#[tauri::command]
pub fn history_policy(state: State<AppState>) -> Result<HistoryPolicy, Error> {
    Ok(unlocked(&state)?.history_policy())
}

#[tauri::command]
pub fn set_history_policy(state: State<AppState>, policy: HistoryPolicy) -> Result<(), Error> {
    unlocked(&state)?.set_history_policy(policy)
}

#[tauri::command]
pub fn history_usage(state: State<AppState>) -> Result<HistoryUsage, Error> {
    unlocked(&state)?
        .notebook()
        .ok_or(Error::NotANotebook)?
        .history_usage()
}

#[tauri::command]
pub fn clean_history(state: State<AppState>) -> Result<usize, Error> {
    let items = unlocked(&state)?;
    items
        .notebook()
        .ok_or(Error::NotANotebook)?
        .clean_history(&items.history_policy())
}

#[tauri::command]
pub fn storage_usage(
    state: State<AppState>,
) -> Result<crate::core::notebook::history::StorageUsage, Error> {
    Ok(unlocked(&state)?
        .notebook()
        .ok_or(Error::NotANotebook)?
        .storage_usage())
}
