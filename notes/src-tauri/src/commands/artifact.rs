use std::sync::MutexGuard;

use tauri::State;

use crate::core::artifacts::Artifacts;
use crate::core::startup::Status;

use crate::core::model::{Artifact, Kind};
use crate::error::Error;
use crate::state::{held, AppState};

/// The notebook, or `Locked` while it is not open: nothing is read or kept in memory
/// behind a locked notebook's back.
pub(super) fn unlocked<'a>(state: &'a State<AppState>) -> Result<MutexGuard<'a, Artifacts>, Error> {
    if *held(&state.status) != Status::Unlocked {
        return Err(Error::Locked);
    }

    Ok(held(&state.artifacts))
}

#[tauri::command]
pub fn list_artifacts(state: State<AppState>) -> Result<Vec<Artifact>, Error> {
    Ok(unlocked(&state)?
        .list()
        .into_iter()
        .map(Artifact::listed)
        .collect())
}

#[tauri::command]
pub fn create_artifact(
    state: State<AppState>,
    name: String,
    kind: Kind,
    parent_id: Option<String>,
) -> Result<Artifact, Error> {
    let mut artifacts = unlocked(&state)?;
    let made = artifacts.create(&name, kind, parent_id)?;
    artifacts.sync_mirror();

    Ok(made)
}

#[tauri::command]
pub fn rename_artifact(
    state: State<AppState>,
    id: String,
    name: String,
) -> Result<Artifact, Error> {
    let mut artifacts = unlocked(&state)?;
    let renamed = artifacts.rename(&id, &name)?;
    artifacts.sync_mirror();

    Ok(renamed)
}

#[tauri::command]
pub fn delete_artifact(state: State<AppState>, id: String) -> Result<(), Error> {
    let mut artifacts = unlocked(&state)?;
    artifacts.delete(&id)?;
    artifacts.sync_mirror();

    Ok(())
}

#[tauri::command]
pub fn move_artifact(
    state: State<AppState>,
    id: String,
    parent_id: Option<String>,
    before_id: Option<String>,
) -> Result<Artifact, Error> {
    let mut artifacts = unlocked(&state)?;
    let moved = artifacts.move_to(&id, parent_id, before_id)?;
    artifacts.sync_mirror();

    Ok(moved)
}

#[tauri::command]
pub fn update_artifact_body(
    state: State<AppState>,
    id: String,
    body: String,
    text: String,
) -> Result<Artifact, Error> {
    let mut artifacts = unlocked(&state)?;
    let saved = artifacts.update_body(&id, &body, &text)?;
    artifacts.sync_mirror();

    Ok(saved)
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
    let mut artifacts = unlocked(&state)?;
    let back = artifacts.restore(&id)?;
    artifacts.sync_mirror();

    Ok(back)
}

/// Erases a deleted item (and what was deleted with it) for good.
#[tauri::command]
pub fn erase_artifact(state: State<AppState>, id: String) -> Result<usize, Error> {
    let mut artifacts = unlocked(&state)?;
    let gone = artifacts.erase(&id)?;
    artifacts.sync_mirror();

    Ok(gone)
}

/// Erases everything in the trash for good.
#[tauri::command]
pub fn empty_trash(state: State<AppState>) -> Result<usize, Error> {
    let mut artifacts = unlocked(&state)?;
    let gone = artifacts.empty_trash()?;
    artifacts.sync_mirror();

    Ok(gone)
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

/// Reads back edits made to the readable files outside the app (the files in the
/// notebook folder). The window calls this when it is shown again; it answers how
/// many notes changed so the page can refresh.
#[tauri::command]
pub fn sync_from_files(state: State<AppState>) -> Result<usize, Error> {
    Ok(unlocked(&state)?.pull_mirror())
}

#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PickedImage {
    src: String,
    blob_id: String,
    mime: String,
    alt: String,
}

#[tauri::command]
pub async fn pick_images(app: tauri::AppHandle, multiple: bool) -> Result<Vec<PickedImage>, Error> {
    use tauri::Manager;
    use tauri_plugin_dialog::DialogExt;

    tauri::async_runtime::spawn_blocking(move || {
        // Do not hold the notebook lock while the user chooses a file.
        let mut dialog = app
            .dialog()
            .file()
            .set_title(if multiple { "Add images" } else { "Add image" })
            .add_filter(
                "Images",
                &["png", "jpg", "jpeg", "webp", "gif", "avif", "bmp"],
            );
        #[cfg(not(any(target_os = "android", target_os = "ios")))]
        if let Some(window) = app.get_webview_window("main") {
            dialog = dialog.set_parent(&window);
        }
        let paths = if multiple {
            dialog.blocking_pick_files().unwrap_or_default()
        } else {
            dialog.blocking_pick_file().into_iter().collect()
        };
        let state = app.state::<AppState>();
        let mut images = Vec::new();
        for selected in paths {
            let path = selected
                .into_path()
                .map_err(|error| Error::Io(error.to_string()))?;
            let extension = path
                .extension()
                .and_then(|value| value.to_str())
                .unwrap_or_default()
                .to_ascii_lowercase();
            let mime = match extension.as_str() {
                "jpg" | "jpeg" => "image/jpeg",
                "png" => "image/png",
                "webp" => "image/webp",
                "gif" => "image/gif",
                "avif" => "image/avif",
                "bmp" => "image/bmp",
                _ => return Err(Error::Io("Choose an image file.".into())),
            };
            if std::fs::metadata(&path)?.len() > 64 * 1024 * 1024 {
                return Err(Error::TooLarge);
            }
            let bytes = std::fs::read(&path)?;
            let (bytes, mime) = crate::core::images::compress(bytes, mime)?;
            let blob_id = unlocked(&state)?.save_blob(&bytes)?;
            images.push(PickedImage {
                src: String::new(),
                blob_id,
                mime: mime.into(),
                alt: path
                    .file_name()
                    .map(|value| value.to_string_lossy().into_owned())
                    .unwrap_or_default(),
            });
        }
        Ok(images)
    })
    .await
    .map_err(|error| Error::Io(error.to_string()))?
}

/// What a page says about itself, and where its picture was kept.
#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LinkPreview {
    title: String,
    description: String,
    site: String,
    image_blob: Option<String>,
    image_mime: Option<String>,
}

/// Fetches one link's preview. The window calls this only when the person asks
/// for it on a link; the picture is kept as a blob like any other image.
#[tauri::command]
pub async fn fetch_link_preview(
    state: State<'_, AppState>,
    url: String,
) -> Result<LinkPreview, Error> {
    let fetched = crate::core::preview::fetch(&url).await.map_err(Error::Preview)?;
    let image_blob = match fetched.image {
        Some(bytes) => unlocked(&state)?.save_blob(&bytes).ok(),
        None => None,
    };

    Ok(LinkPreview {
        title: fetched.meta.title,
        description: fetched.meta.description,
        site: fetched.meta.site,
        image_mime: image_blob.as_ref().map(|_| "image/jpeg".to_owned()),
        image_blob,
    })
}

/// Puts every loose note at the top of the notebook into the Inbox folder (welcome notes stay).
/// Answers how many moved.
#[tauri::command]
pub fn tidy_top_level(state: State<AppState>) -> Result<usize, Error> {
    let mut artifacts = unlocked(&state)?;
    let moved = artifacts.tidy_top_level()?;
    artifacts.sync_mirror();

    Ok(moved)
}

/// Keeps picture bytes from the clipboard: sniffed, shrunk like any picked photo, sealed as a blob.
#[tauri::command]
pub fn keep_image(
    state: State<AppState>,
    request: tauri::ipc::Request<'_>,
) -> Result<PickedImage, Error> {
    let tauri::ipc::InvokeBody::Raw(bytes) = request.body() else {
        return Err(Error::Io("the picture must be sent as raw bytes".into()));
    };
    store_picture(&state, bytes.clone(), String::new())
}

/// Downloads a picture that a pasted page pointed to, so the note keeps its own copy.
#[tauri::command]
pub async fn fetch_image(state: State<'_, AppState>, url: String) -> Result<PickedImage, Error> {
    let bytes = crate::core::preview::download_image(&url)
        .await
        .map_err(Error::Preview)?;
    let alt = url
        .split(['?', '#'])
        .next()
        .and_then(|path| path.rsplit('/').next())
        .unwrap_or_default()
        .to_owned();

    store_picture(&state, bytes, alt)
}

fn store_picture(state: &State<AppState>, bytes: Vec<u8>, alt: String) -> Result<PickedImage, Error> {
    let mime = crate::core::images::sniff(&bytes)
        .ok_or_else(|| Error::Io("That is not a picture.".into()))?;
    let (bytes, mime) = crate::core::images::compress(bytes, mime)?;
    let blob_id = unlocked(state)?.save_blob(&bytes)?;

    Ok(PickedImage {
        src: String::new(),
        blob_id,
        mime,
        alt,
    })
}

#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PickedFile {
    blob_id: String,
    name: String,
    mime: String,
    size: u64,
}

/// What a file is, from its extension; the note only needs to tell a video or a PDF from the rest.
fn mime_of(name: &str) -> &'static str {
    match name.rsplit('.').next().unwrap_or_default().to_ascii_lowercase().as_str() {
        "mp4" | "m4v" => "video/mp4",
        "webm" => "video/webm",
        "mov" => "video/quicktime",
        "ogv" => "video/ogg",
        "pdf" => "application/pdf",
        "txt" | "md" => "text/plain",
        "csv" => "text/csv",
        "json" => "application/json",
        "zip" => "application/zip",
        "doc" | "docx" => "application/msword",
        "xls" | "xlsx" => "application/vnd.ms-excel",
        "ppt" | "pptx" => "application/vnd.ms-powerpoint",
        _ => "application/octet-stream",
    }
}

/// Lets the person choose any file and keeps it in the notebook as a sealed blob (no shrinking).
#[tauri::command]
pub async fn pick_file(app: tauri::AppHandle, video_only: bool) -> Result<Option<PickedFile>, Error> {
    use tauri::Manager;
    use tauri_plugin_dialog::DialogExt;

    tauri::async_runtime::spawn_blocking(move || {
        let mut dialog = app.dialog().file().set_title(if video_only { "Add video" } else { "Add file" });
        if video_only {
            dialog = dialog.add_filter("Video", &["mp4", "m4v", "webm", "mov", "ogv"]);
        }
        #[cfg(not(any(target_os = "android", target_os = "ios")))]
        if let Some(window) = app.get_webview_window("main") {
            dialog = dialog.set_parent(&window);
        }
        let Some(selected) = dialog.blocking_pick_file() else {
            return Ok(None);
        };
        let path = selected.into_path().map_err(|error| Error::Io(error.to_string()))?;
        let size = std::fs::metadata(&path)?.len();
        if size > 256 * 1024 * 1024 {
            return Err(Error::TooLarge);
        }
        let bytes = std::fs::read(&path)?;
        let name = path
            .file_name()
            .map(|value| value.to_string_lossy().into_owned())
            .unwrap_or_default();
        let state = app.state::<AppState>();
        let blob_id = unlocked(&state)?.save_blob(&bytes)?;

        Ok(Some(PickedFile {
            blob_id,
            mime: mime_of(&name).into(),
            name,
            size,
        }))
    })
    .await
    .map_err(|error| Error::Io(error.to_string()))?
}

/// Writes a file kept in the notebook out to a place the person chooses. Answers whether it was saved.
#[tauri::command]
pub async fn save_file_as(app: tauri::AppHandle, id: String, name: String) -> Result<bool, Error> {
    use tauri::Manager;
    use tauri_plugin_dialog::DialogExt;

    tauri::async_runtime::spawn_blocking(move || {
        let state = app.state::<AppState>();
        let bytes = unlocked(&state)?.load_blob(&id)?;
        let mut dialog = app.dialog().file().set_title("Save file").set_file_name(&name);
        #[cfg(not(any(target_os = "android", target_os = "ios")))]
        if let Some(window) = app.get_webview_window("main") {
            dialog = dialog.set_parent(&window);
        }
        let Some(target) = dialog.blocking_save_file() else {
            return Ok(false);
        };
        let path = target.into_path().map_err(|error| Error::Io(error.to_string()))?;
        std::fs::write(path, bytes)?;

        Ok(true)
    })
    .await
    .map_err(|error| Error::Io(error.to_string()))?
}
