use super::artifact::unlocked;
use crate::{
    core::books::{
        sources::{self, Item, Page},
        Chapter, Entry, Index, Permissions, Source,
    },
    error::Error,
    state::AppState,
};
use tauri::State;
#[tauri::command]
pub fn books_library(state: State<AppState>) -> Result<Index, Error> {
    unlocked(&state)?.books_store()?.books_index()
}
#[tauri::command]
pub fn books_pdf(state: State<AppState>, id: String) -> Result<tauri::ipc::Response, Error> {
    Ok(tauri::ipc::Response::new(
        unlocked(&state)?.books_store()?.books_pdf(&id)?,
    ))
}
#[tauri::command]
pub fn books_chapter(
    state: State<AppState>,
    id: String,
    chapter_id: String,
) -> Result<Chapter, Error> {
    unlocked(&state)?
        .books_store()?
        .books_document(&id)?
        .chapters
        .into_iter()
        .find(|c| c.id == chapter_id)
        .ok_or(Error::NotFound)
}
#[tauri::command]
pub fn books_permissions(state: State<AppState>, id: String) -> Result<Permissions, Error> {
    let items = unlocked(&state)?;
    let index = items.books_store()?.books_index()?;
    Ok(index
        .entries
        .iter()
        .find(|e| e.id == id)
        .ok_or(Error::NotFound)?
        .permissions())
}
#[tauri::command]
pub fn books_remove(state: State<AppState>, id: String) -> Result<(), Error> {
    unlocked(&state)?.books_store()?.books_remove(&id)
}
#[tauri::command]
pub fn books_collection(
    state: State<AppState>,
    id: String,
    collections: Vec<String>,
) -> Result<(), Error> {
    if collections.len() > 100 || collections.iter().any(|v| v.len() > 100) {
        return Err(Error::TooLarge);
    }
    let items = unlocked(&state)?;
    let store = items.books_store()?;
    let mut index = store.books_index()?;
    let entry = index
        .entries
        .iter_mut()
        .find(|e| e.id == id)
        .ok_or(Error::NotFound)?;
    entry.collections = collections;
    store.books_save_index(&index)
}
#[tauri::command]
pub fn books_source_save(state: State<AppState>, mut source: Source) -> Result<Source, Error> {
    if source.builtin || source.id == "notables" {
        return Err(Error::Protected);
    }
    if source.name.trim().is_empty()
        || source.name.len() > 100
        || !matches!(source.kind.as_str(), "opds" | "archive")
    {
        return Err(Error::Io(
            "Name this source and choose a supported catalogue type.".into(),
        ));
    }
    if source.kind == "archive" {
        source.endpoint = Some("https://archive.org".into());
    }
    sources::url(source.endpoint.as_deref().unwrap_or(""))?;
    let items = unlocked(&state)?;
    let store = items.books_store()?;
    let mut index = store.books_index()?;
    if source.id.is_empty() {
        source.id = crate::core::crypto::random_hex_id()?;
    }
    if !crate::core::notebook::valid_id(&source.id) {
        return Err(Error::NotFound);
    }
    source.builtin = false;
    if let Some(existing) = index.sources.iter_mut().find(|s| s.id == source.id) {
        *existing = source.clone();
    } else {
        index.sources.push(source.clone());
    }
    store.books_save_index(&index)?;
    Ok(source)
}
#[tauri::command]
pub fn books_source_remove(state: State<AppState>, id: String) -> Result<(), Error> {
    if id == "notables" {
        return Err(Error::Protected);
    }
    let items = unlocked(&state)?;
    let store = items.books_store()?;
    let mut index = store.books_index()?;
    if store.read_only() {
        return Err(Error::ReadOnly);
    }
    crate::core::books::credentials::save(store, &id, "")?;
    index.sources.retain(|s| s.id != id);
    store.books_save_index(&index)
}
#[tauri::command]
pub async fn books_search(
    state: State<'_, AppState>,
    source_id: String,
    query: String,
    page: Option<String>,
    category: Option<String>,
    publication_type: Option<String>,
) -> Result<Page, Error> {
    let (source, token) = {
        let items = unlocked(&state)?;
        let store = items.books_store()?;
        let source = store
            .books_index()?
            .sources
            .into_iter()
            .find(|s| s.id == source_id)
            .ok_or(Error::NotFound)?;
        let token = crate::core::books::credentials::load(store, &source.id)?;
        (source, token)
    };
    if query.len() > 500 || category.as_ref().is_some_and(|value| value.len() > 100) {
        return Err(Error::TooLarge);
    }
    sources::search(
        &source,
        &query,
        page.as_deref(),
        token.as_deref(),
        category.as_deref(),
        publication_type.as_deref(),
    )
    .await
}
#[tauri::command]
pub async fn books_source_item(
    state: State<'_, AppState>,
    source_id: String,
    item: Item,
) -> Result<Item, Error> {
    let (source, token) = {
        let items = unlocked(&state)?;
        let store = items.books_store()?;
        let source = store
            .books_index()?
            .sources
            .into_iter()
            .find(|s| s.id == source_id && s.enabled)
            .ok_or(Error::NotFound)?;
        let token = crate::core::books::credentials::load(store, &source.id)?;
        (source, token)
    };
    if source.kind == "archive" {
        sources::archive_item(&item.remote_id).await
    } else if item.title.trim().is_empty() {
        // A reloaded details URL may no longer have its catalogue preview in memory.
        let mut page = None;
        let mut seen = std::collections::HashSet::new();
        for _ in 0..5 {
            let result =
                sources::search(&source, "", page.as_deref(), token.as_deref(), None, None).await?;
            if let Some(found) = result
                .items
                .into_iter()
                .find(|found| found.remote_id == item.remote_id)
            {
                return Ok(found);
            }
            match result.next {
                Some(next) if seen.insert(next.clone()) => page = Some(next),
                _ => break,
            }
        }
        Err(Error::NotFound)
    } else {
        Ok(item)
    }
}
#[tauri::command]
pub async fn books_acquire(
    state: State<'_, AppState>,
    source_id: String,
    item: Item,
    format: Option<String>,
) -> Result<Entry, Error> {
    let (source, notebook, token) = {
        let items = unlocked(&state)?;
        let store = items.books_store()?;
        (
            store
                .books_index()?
                .sources
                .into_iter()
                .find(|s| s.id == source_id && s.enabled)
                .ok_or(Error::NotFound)?,
            store.id().to_owned(),
            crate::core::books::credentials::load(store, &source_id)?,
        )
    };
    let item = if source.kind == "archive" {
        sources::archive_item(&item.remote_id).await?
    } else {
        item
    };
    let pdf = match format.as_deref() {
        None | Some("epub") => false,
        Some("pdf") => true,
        _ => return Err(Error::Protected),
    };
    let address = if pdf {
        item.pdf_download_url.as_deref()
    } else {
        item.download_url.as_deref()
    }
    .ok_or_else(|| {
        Error::Preview("This edition has no supported public download in that format.".into())
    })?;
    let auth_origin = source
        .endpoint
        .as_deref()
        .and_then(|e| sources::url(e).ok())
        .map(|u| u.origin().ascii_serialization());
    let bytes = sources::fetch(
        address,
        token.as_deref(),
        auth_origin.as_deref(),
        if pdf {
            crate::core::books::pdf::MAX_INPUT
        } else {
            crate::core::books::epub::MAX_INPUT
        },
    )
    .await?;
    let parsed = tauri::async_runtime::spawn_blocking(move || {
        let (entry, doc) = crate::core::books::epub::parse(
            &bytes,
            if pdf { "download.pdf" } else { "download.epub" },
        )?;
        Ok::<_, Error>((entry, doc, bytes))
    })
    .await
    .map_err(|_| Error::Io("Book import could not finish.".into()))??;
    let (mut entry, doc, bytes) = parsed;
    if entry.title.trim().is_empty() || entry.title == "download" {
        entry.title = item.title.clone();
    }
    if entry.author.trim().is_empty() {
        entry.author = item.author.clone();
    }
    if entry.description.trim().is_empty() {
        entry.description = item.description.clone();
    }
    let file_rights = std::mem::take(&mut entry.licence.statement);
    entry.social = item.social;
    entry.origin = "catalogue".into();
    entry.source_id = Some(source.id);
    entry.remote_id = Some(item.remote_id);
    entry.canonical_url = item
        .canonical_url
        .and_then(|u| sources::url(&u).ok().map(|v| v.to_string()));
    entry.licence = item.licence;
    if !file_rights.trim().is_empty() && entry.licence.statement != file_rights {
        entry.licence.statement = if entry.licence.statement.trim().is_empty() {
            file_rights
        } else {
            format!(
                "{}\n\nFile rights statement: {}",
                entry.licence.statement, file_rights
            )
        };
    }
    entry.licence.evidence_url = entry
        .licence
        .evidence_url
        .and_then(|u| sources::url(&u).ok().map(|v| v.to_string()));
    let items = unlocked(&state)?;
    let store = items.books_store()?;
    if store.id() != notebook {
        return Err(Error::Locked);
    }
    store.books_import(entry, &doc, &bytes)
}
#[derive(serde::Serialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct ImportResult {
    added: usize,
    existing: usize,
    cancelled: bool,
}

struct ImportGuard<'a>(&'a std::sync::Mutex<Option<std::sync::Arc<std::sync::atomic::AtomicBool>>>);
impl Drop for ImportGuard<'_> {
    fn drop(&mut self) {
        crate::state::held(self.0).take();
    }
}

#[tauri::command]
pub fn books_cancel_import(state: State<AppState>) {
    if let Some(cancel) = crate::state::held(&state.book_import).as_ref() {
        cancel.store(true, std::sync::atomic::Ordering::Relaxed);
    }
}

#[tauri::command]
pub async fn books_import(
    app: tauri::AppHandle,
    state: State<'_, AppState>,
) -> Result<ImportResult, Error> {
    use std::{
        io::Read,
        sync::{
            atomic::{AtomicBool, Ordering},
            Arc,
        },
    };
    use tauri_plugin_dialog::DialogExt;
    use tauri_plugin_fs::FsExt;
    let notebook = unlocked(&state)?.books_store()?.id().to_owned();
    let cancel = Arc::new(AtomicBool::new(false));
    {
        let mut active = crate::state::held(&state.book_import);
        if active.is_some() {
            return Err(Error::Preview(
                "Another book import is still running.".into(),
            ));
        }
        *active = Some(cancel.clone());
    }
    let _guard = ImportGuard(&state.book_import);
    let worker_cancel = cancel.clone();
    let picked = tauri::async_runtime::spawn_blocking(move || {
        let choices = app
            .dialog()
            .file()
            .set_title("Import books")
            .add_filter("Books", &["epub", "pdf", "txt", "md"])
            .blocking_pick_files();
        let Some(choices) = choices else {
            return Ok(None);
        };
        if choices.len() > 10 {
            return Err(Error::Preview("Import up to ten books at a time.".into()));
        }
        let mut total_bytes = 0usize;
        let mut result = vec![];
        for choice in choices {
            if worker_cancel.load(Ordering::Relaxed) {
                return Err(Error::Cancelled);
            }
            let name = choice.to_string();
            let mut file = app
                .fs()
                .open(
                    choice,
                    tauri_plugin_fs::OpenOptions::new().read(true).clone(),
                )
                .map_err(Error::from)?;
            if file.metadata()?.len() > crate::core::books::epub::MAX_INPUT as u64 {
                return Err(Error::Preview(
                    "Each book must be 300 MB or smaller.".into(),
                ));
            }
            let mut bytes = Vec::new();
            let mut chunk = [0u8; 65_536];
            loop {
                if worker_cancel.load(Ordering::Relaxed) {
                    return Err(Error::Cancelled);
                }
                let count = file.read(&mut chunk)?;
                if count == 0 {
                    break;
                }
                total_bytes += count;
                if bytes.len() + count > crate::core::books::epub::MAX_INPUT {
                    return Err(Error::Preview(
                        "Each book must be 300 MB or smaller.".into(),
                    ));
                }
                if total_bytes > 512 * 1024 * 1024 {
                    return Err(Error::Preview(
                        "Select up to 512 MB of books at a time.".into(),
                    ));
                }
                bytes.extend_from_slice(&chunk[..count]);
            }
            let (entry, doc) = crate::core::books::epub::parse_cancellable(&bytes, &name, &|| {
                worker_cancel.load(Ordering::Relaxed)
            })
            .map_err(|error| match error {
                Error::Cancelled => Error::Cancelled,
                other => Error::Preview(format!(
                    "{}: {}",
                    name.rsplit(['/', '\\']).next().unwrap_or(&name),
                    other
                )),
            })?;
            result.push((entry, doc, bytes));
        }
        Ok(Some(result))
    })
    .await
    .map_err(|_| Error::Preview("Book import could not finish. Nothing was added.".into()))?;
    let picked = match picked {
        Ok(Some(picked)) => picked,
        Ok(None) | Err(Error::Cancelled) => {
            return Ok(ImportResult {
                cancelled: true,
                ..Default::default()
            })
        }
        Err(error) => return Err(error),
    };
    let items = unlocked(&state)?;
    let store = items.books_store()?;
    if store.id() != notebook {
        return Err(Error::Locked);
    }
    let before = store.books_index()?.entries.len();
    let batch: Vec<_> = picked
        .iter()
        .map(|(entry, doc, bytes)| (entry, doc, bytes.as_slice()))
        .collect();
    match store.books_import_batch(&batch, &|| cancel.load(Ordering::Relaxed)) {
        Ok(entries) => {
            let added = store.books_index()?.entries.len() - before;
            Ok(ImportResult {
                added,
                existing: entries.len() - added,
                cancelled: false,
            })
        }
        Err(Error::Cancelled) => Ok(ImportResult {
            cancelled: true,
            ..Default::default()
        }),
        Err(error) => Err(error),
    }
}
#[tauri::command]
pub async fn books_export(
    app: tauri::AppHandle,
    state: State<'_, AppState>,
    id: String,
) -> Result<bool, Error> {
    use tauri_plugin_dialog::DialogExt;
    let (bytes, title, format) = {
        let items = unlocked(&state)?;
        let store = items.books_store()?;
        let index = store.books_index()?;
        let entry = index
            .entries
            .iter()
            .find(|e| e.id == id)
            .ok_or(Error::NotFound)?;
        entry.require_export()?;
        (
            store.books_original(&id)?,
            entry.title.clone(),
            entry.format.clone(),
        )
    };
    tauri::async_runtime::spawn_blocking(move || {
        let Some(path) = app
            .dialog()
            .file()
            .set_file_name(format!(
                "{}.{}",
                title.replace(['/', '\\'], "-"),
                match format.as_str() {
                    "pdf" => "pdf",
                    "text" => "txt",
                    "markdown" => "md",
                    _ => "epub",
                }
            ))
            .blocking_save_file()
        else {
            return Ok(false);
        };
        let path = path.into_path().map_err(|e| Error::Io(e.to_string()))?;
        let temp = path.with_extension(format!("{}.part", crate::core::crypto::random_hex_id()?));
        std::fs::write(&temp, bytes)?;
        std::fs::rename(temp, path)?;
        Ok(true)
    })
    .await
    .map_err(|_| Error::Io("Export could not finish.".into()))?
}

#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SearchHit {
    chapter_id: String,
    block: usize,
    text: String,
}
#[tauri::command]
pub fn books_search_text(
    state: State<AppState>,
    id: String,
    query: String,
) -> Result<Vec<SearchHit>, Error> {
    let query = query.trim().to_lowercase();
    if query.is_empty() {
        return Ok(vec![]);
    }
    if query.len() > 500 {
        return Err(Error::TooLarge);
    }
    let items = unlocked(&state)?;
    let document = items.books_store()?.books_document(&id)?;
    let mut found = vec![];
    for chapter in document.chapters {
        for (block, value) in chapter.blocks.iter().enumerate() {
            let text = value["runs"]
                .as_array()
                .into_iter()
                .flatten()
                .filter_map(|r| r["text"].as_str())
                .collect::<Vec<_>>()
                .join("");
            if text.to_lowercase().contains(&query) {
                found.push(SearchHit {
                    chapter_id: chapter.id.clone(),
                    block,
                    text: text.chars().take(300).collect(),
                });
                if found.len() >= 50 {
                    return Ok(found);
                }
            }
        }
    }
    Ok(found)
}
#[tauri::command]
pub fn books_source_credential(
    state: State<AppState>,
    id: String,
    token: String,
) -> Result<(), Error> {
    if token.len() > 16_000 || token.contains(['\r', '\n']) {
        return Err(Error::TooLarge);
    }
    let items = unlocked(&state)?;
    let store = items.books_store()?;
    if store.read_only() {
        return Err(Error::ReadOnly);
    }
    if !store.books_index()?.sources.iter().any(|s| s.id == id) {
        return Err(Error::NotFound);
    }
    crate::core::books::credentials::save(store, &id, token.trim())
}
#[tauri::command]
pub async fn books_social(
    state: State<'_, AppState>,
    id: String,
    action: String,
    body: Option<serde_json::Value>,
) -> Result<serde_json::Value, Error> {
    let (source, address, token, remote_id) = {
        let items = unlocked(&state)?;
        let store = items.books_store()?;
        let index = store.books_index()?;
        let entry = index
            .entries
            .iter()
            .find(|e| e.id == id)
            .ok_or(Error::NotFound)?;
        let source = index
            .sources
            .iter()
            .find(|s| Some(&s.id) == entry.source_id.as_ref() && s.enabled)
            .ok_or(Error::NotFound)?
            .clone();
        let links = entry
            .social
            .as_ref()
            .ok_or_else(|| Error::Io("This source has no connected social service.".into()))?;
        let address = match action.as_str() {
            "comments" | "comment" => links.comments.clone(),
            "like" => links.like.clone(),
            "report" => links.report.clone(),
            _ => return Err(Error::Protected),
        }
        .ok_or_else(|| Error::Io("This source does not offer that action.".into()))?;
        let token = crate::core::books::credentials::load(store, &source.id)?;
        (source, address, token, entry.remote_id.clone())
    };
    let endpoint = sources::url(source.endpoint.as_deref().ok_or(Error::NotFound)?)?;
    let destination = sources::url(&address)?;
    if endpoint.origin() != destination.origin() {
        return Err(Error::Io(
            "Social actions must stay on the configured source's origin.".into(),
        ));
    }
    if action == "comments" {
        let bytes = sources::fetch(
            &address,
            token.as_deref(),
            Some(&endpoint.origin().ascii_serialization()),
            2_000_000,
        )
        .await?;
        return serde_json::from_slice(&bytes)
            .map_err(|_| Error::Io("The source returned unreadable comments.".into()));
    }
    let token = token.ok_or_else(|| {
        Error::Io("Add this source's access token before posting public actions.".into())
    })?;
    let mut body = body.unwrap_or_else(|| serde_json::json!({}));
    if !body.is_object() || serde_json::to_vec(&body).map_err(|_| Error::Damaged)?.len() > 12_000 {
        return Err(Error::TooLarge);
    }
    body["publicationId"] = serde_json::json!(remote_id);
    let value = sources::social_post(&address, &token, &body).await?;
    if value.get("id").is_none() && value.get("accepted") != Some(&serde_json::Value::Bool(true)) {
        return Err(Error::Io(
            "The source did not acknowledge this action.".into(),
        ));
    }
    Ok(value)
}

#[tauri::command]
pub fn books_cover(state: State<AppState>, id: String) -> Result<Option<String>, Error> {
    unlocked(&state)?.books_store()?.books_cover(&id)
}

#[tauri::command]
pub async fn books_catalogue_cover(
    state: State<'_, AppState>,
    source_id: String,
    cover_url: String,
) -> Result<String, Error> {
    use base64::{engine::general_purpose::STANDARD, Engine};
    let (source, token) = {
        let items = unlocked(&state)?;
        let store = items.books_store()?;
        let source = store
            .books_index()?
            .sources
            .into_iter()
            .find(|source| source.id == source_id && source.enabled)
            .ok_or(Error::NotFound)?;
        let token = crate::core::books::credentials::load(store, &source.id)?;
        (source, token)
    };
    let origin = sources::url(source.endpoint.as_deref().ok_or(Error::NotFound)?)?
        .origin()
        .ascii_serialization();
    let bytes = sources::fetch(&cover_url, token.as_deref(), Some(&origin), 3_000_000).await?;
    let mut reader = image::ImageReader::new(std::io::Cursor::new(bytes)).with_guessed_format()?;
    let mut limits = image::Limits::default();
    limits.max_alloc = Some(64 * 1024 * 1024);
    limits.max_image_width = Some(4096);
    limits.max_image_height = Some(4096);
    reader.limits(limits);
    let picture = reader
        .decode()
        .map_err(|_| Error::Preview("Cover image unavailable.".into()))?
        .thumbnail(640, 960);
    let mut encoded = Vec::new();
    image::codecs::jpeg::JpegEncoder::new_with_quality(&mut encoded, 80)
        .encode_image(&picture.to_rgb8())
        .map_err(|_| Error::Preview("Cover image unavailable.".into()))?;
    Ok(format!(
        "data:image/jpeg;base64,{}",
        STANDARD.encode(encoded)
    ))
}
