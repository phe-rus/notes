use tauri::State;

use crate::core::model::{Artifact, Kind};
use crate::error::Error;
use crate::state::AppState;

#[tauri::command]
pub fn list_artifacts(state: State<AppState>) -> Vec<Artifact> {
    state.artifacts.lock().unwrap().list()
}

#[tauri::command]
pub fn create_artifact(
    state: State<AppState>,
    name: String,
    kind: Kind,
    parent_id: Option<String>,
) -> Result<Artifact, Error> {
    state
        .artifacts
        .lock()
        .unwrap()
        .create(&name, kind, parent_id)
}

#[tauri::command]
pub fn rename_artifact(
    state: State<AppState>,
    id: String,
    name: String,
) -> Result<Artifact, Error> {
    state.artifacts.lock().unwrap().rename(&id, &name)
}

#[tauri::command]
pub fn delete_artifact(state: State<AppState>, id: String) -> Result<(), Error> {
    state.artifacts.lock().unwrap().delete(&id)
}

#[tauri::command]
pub fn move_artifact(
    state: State<AppState>,
    id: String,
    parent_id: Option<String>,
    before_id: Option<String>,
) -> Result<Artifact, Error> {
    state
        .artifacts
        .lock()
        .unwrap()
        .move_to(&id, parent_id, before_id)
}

#[tauri::command]
pub fn update_artifact_body(
    state: State<AppState>,
    id: String,
    body: String,
    text: String,
) -> Result<Artifact, Error> {
    state.artifacts.lock().unwrap().update_body(&id, &body, &text)
}

/// A note's body, read when the note opens. The list leaves bodies out.
#[tauri::command]
pub fn get_artifact_body(state: State<AppState>, id: String) -> Result<String, Error> {
    state.artifacts.lock().unwrap().body_of(&id)
}

#[tauri::command]
pub fn list_trashed_artifacts(state: State<AppState>) -> Vec<Artifact> {
    state.artifacts.lock().unwrap().list_trashed()
}

#[tauri::command]
pub fn restore_artifact(state: State<AppState>, id: String) -> Result<Vec<Artifact>, Error> {
    state.artifacts.lock().unwrap().restore(&id)
}

/// Keeps an attachment. The bytes travel as the raw request body, not as JSON.
#[tauri::command]
pub fn save_blob(state: State<AppState>, request: tauri::ipc::Request<'_>) -> Result<String, Error> {
    let tauri::ipc::InvokeBody::Raw(bytes) = request.body() else {
        return Err(Error::Io("the attachment must be sent as raw bytes".into()));
    };

    state.artifacts.lock().unwrap().save_blob(bytes)
}

#[tauri::command]
pub fn load_blob(state: State<AppState>, id: String) -> Result<tauri::ipc::Response, Error> {
    state
        .artifacts
        .lock()
        .unwrap()
        .load_blob(&id)
        .map(tauri::ipc::Response::new)
}
