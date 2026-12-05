use std::sync::MutexGuard;

use tauri::State;

use crate::core::artifacts::Artifacts;
use crate::core::startup::Status;

use crate::core::model::{Artifact, Kind};
use crate::error::Error;
use crate::state::AppState;

/// The notebook, or `Locked` while it is not open: nothing is read or kept in memory
/// behind a locked notebook's back.
fn unlocked<'a>(state: &'a State<AppState>) -> Result<MutexGuard<'a, Artifacts>, Error> {
    if *state.status.lock().unwrap() != Status::Unlocked {
        return Err(Error::Locked);
    }

    Ok(state.artifacts.lock().unwrap())
}

#[tauri::command]
pub fn list_artifacts(state: State<AppState>) -> Result<Vec<Artifact>, Error> {
    Ok(unlocked(&state)?.list())
}

#[tauri::command]
pub fn create_artifact(
    state: State<AppState>,
    name: String,
    kind: Kind,
    parent_id: Option<String>,
) -> Result<Artifact, Error> {
    unlocked(&state)?.create(&name, kind, parent_id)
}

#[tauri::command]
pub fn rename_artifact(
    state: State<AppState>,
    id: String,
    name: String,
) -> Result<Artifact, Error> {
    unlocked(&state)?.rename(&id, &name)
}

#[tauri::command]
pub fn delete_artifact(state: State<AppState>, id: String) -> Result<(), Error> {
    unlocked(&state)?.delete(&id)
}

#[tauri::command]
pub fn move_artifact(
    state: State<AppState>,
    id: String,
    parent_id: Option<String>,
    before_id: Option<String>,
) -> Result<Artifact, Error> {
    unlocked(&state)?.move_to(&id, parent_id, before_id)
}

#[tauri::command]
pub fn update_artifact_body(
    state: State<AppState>,
    id: String,
    body: String,
    text: String,
) -> Result<Artifact, Error> {
    unlocked(&state)?.update_body(&id, &body, &text)
}

/// A note's body, read when the note opens. The list leaves bodies out.
#[tauri::command]
pub fn get_artifact_body(state: State<AppState>, id: String) -> Result<String, Error> {
    unlocked(&state)?.body_of(&id)
}

#[tauri::command]
pub fn list_trashed_artifacts(state: State<AppState>) -> Result<Vec<Artifact>, Error> {
    Ok(unlocked(&state)?.list_trashed())
}

#[tauri::command]
pub fn restore_artifact(state: State<AppState>, id: String) -> Result<Vec<Artifact>, Error> {
    unlocked(&state)?.restore(&id)
}

/// Keeps an attachment. The bytes travel as the raw request body, not as JSON.
#[tauri::command]
pub fn save_blob(
    state: State<AppState>,
    request: tauri::ipc::Request<'_>,
) -> Result<String, Error> {
    let tauri::ipc::InvokeBody::Raw(bytes) = request.body() else {
        return Err(Error::Io("the attachment must be sent as raw bytes".into()));
    };

    unlocked(&state)?.save_blob(bytes)
}

#[tauri::command]
pub fn load_blob(state: State<AppState>, id: String) -> Result<tauri::ipc::Response, Error> {
    unlocked(&state)?
        .load_blob(&id)
        .map(tauri::ipc::Response::new)
}
