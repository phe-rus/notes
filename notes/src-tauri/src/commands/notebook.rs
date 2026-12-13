use super::artifact::unlocked;
use crate::core::{
    model::{Artifact, DatabaseConfig},
    search::{SearchFilter, SearchResults},
};
use crate::{error::Error, state::AppState};
use tauri::State;

#[tauri::command]
pub fn search_notes(
    state: State<AppState>,
    query: String,
    filter: SearchFilter,
) -> Result<SearchResults, Error> {
    Ok(unlocked(&state)?.search(&query, &filter))
}

#[derive(serde::Serialize)]
pub struct Connections {
    outgoing: Vec<Artifact>,
    incoming: Vec<Artifact>,
}
#[tauri::command]
pub fn note_connections(state: State<AppState>, id: String) -> Result<Connections, Error> {
    let items = unlocked(&state)?.list();
    let item = items
        .iter()
        .find(|a| a.id == id && a.feeds_views())
        .ok_or(Error::NotFound)?;
    let outgoing = items
        .iter()
        .filter(|a| a.feeds_views() && item.links.contains(&a.id))
        .cloned()
        .collect();
    let incoming = items
        .iter()
        .filter(|a| a.feeds_views() && a.links.contains(&id))
        .cloned()
        .collect();
    Ok(Connections { outgoing, incoming })
}

#[derive(serde::Serialize)]
pub struct Graph {
    nodes: Vec<Artifact>,
    /// Links written between notes.
    edges: Vec<(String, String)>,
    /// A folder and each live item directly inside it.
    contains: Vec<(String, String)>,
}
#[tauri::command]
pub fn note_graph(state: State<AppState>) -> Result<Graph, Error> {
    let items = unlocked(&state)?.list();
    let live: std::collections::HashSet<_> = items
        .iter()
        .filter(|a| a.feeds_views())
        .map(|a| a.id.as_str())
        .collect();
    let edges: Vec<_> = items
        .iter()
        .filter(|a| a.feeds_views())
        .flat_map(|a| {
            a.links
                .iter()
                .filter(|id| live.contains(id.as_str()))
                .map(|id| (a.id.clone(), id.clone()))
        })
        .collect();
    let contains: Vec<_> = items
        .iter()
        .filter(|a| a.feeds_views())
        .filter_map(|a| {
            let parent = a.parent_id.as_ref()?;
            live.contains(parent.as_str())
                .then(|| (parent.clone(), a.id.clone()))
        })
        .collect();
    let nodes = items.iter().filter(|a| a.feeds_views()).cloned().collect();
    Ok(Graph {
        nodes,
        edges,
        contains,
    })
}

#[tauri::command]
pub fn configure_database(
    state: State<AppState>,
    id: String,
    config: DatabaseConfig,
) -> Result<Artifact, Error> {
    let mut items = unlocked(&state)?;
    let item = items.configure_database(&id, config)?;
    items.sync_mirror();
    Ok(item)
}

#[tauri::command]
pub fn book_set(
    state: State<AppState>,
    id: String,
    book: Option<crate::core::model::BookConfig>,
) -> Result<Artifact, Error> {
    let mut items = unlocked(&state)?;
    let item = items.set_book(&id, book)?;
    items.sync_mirror();
    Ok(item)
}

#[tauri::command]
pub fn chapter_set(
    state: State<AppState>,
    id: String,
    chapter_state: Option<String>,
    free: Option<bool>,
) -> Result<Artifact, Error> {
    let mut items = unlocked(&state)?;
    let item = items.set_chapter(&id, chapter_state, free)?;
    items.sync_mirror();
    Ok(item)
}

#[tauri::command]
pub fn reading_state_get(
    state: State<AppState>,
    book_id: String,
) -> Result<Option<serde_json::Value>, Error> {
    unlocked(&state)?.reading_state(&book_id)
}

#[tauri::command]
pub fn reading_state_put(
    state: State<AppState>,
    book_id: String,
    value: serde_json::Value,
) -> Result<(), Error> {
    unlocked(&state)?.set_reading_state(&book_id, &value)
}

#[tauri::command]
pub fn set_word_goal(
    state: State<AppState>,
    id: String,
    words: Option<u32>,
) -> Result<Artifact, Error> {
    let mut items = unlocked(&state)?;
    let item = items.set_word_goal(&id, words)?;
    items.sync_mirror();
    Ok(item)
}

#[tauri::command]
pub fn set_look(
    state: State<AppState>,
    id: String,
    icon: Option<String>,
    cover: Option<String>,
    width: Option<String>,
    small: Option<String>,
    cover_image: Option<String>,
) -> Result<Artifact, Error> {
    let mut items = unlocked(&state)?;
    let item = items.set_look(&id, icon, cover, width, small, cover_image)?;
    items.sync_mirror();
    Ok(item)
}

#[tauri::command]
pub fn set_comments(
    state: State<AppState>,
    id: String,
    comments: String,
) -> Result<Artifact, Error> {
    let mut items = unlocked(&state)?;
    let item = items.set_comments(&id, comments)?;
    items.sync_mirror();
    Ok(item)
}

#[tauri::command]
pub fn set_paper_style(
    state: State<AppState>,
    id: String,
    style: String,
) -> Result<Artifact, Error> {
    let mut items = unlocked(&state)?;
    let item = items.set_paper(&id, style)?;
    items.sync_mirror();
    Ok(item)
}

#[tauri::command]
pub fn set_invoice_paid(
    state: State<AppState>,
    id: String,
    paid: bool,
) -> Result<Artifact, Error> {
    let mut items = unlocked(&state)?;
    let item = items.set_paid(&id, paid)?;
    items.sync_mirror();
    Ok(item)
}

#[tauri::command]
pub fn start_mind_map(state: State<AppState>, id: String) -> Result<Artifact, Error> {
    let mut items = unlocked(&state)?;
    let item = items.start_mind_map(&id)?;
    items.sync_mirror();
    Ok(item)
}

#[tauri::command]
pub fn set_smart_folder(
    state: State<AppState>,
    id: String,
    query: String,
) -> Result<Artifact, Error> {
    let mut items = unlocked(&state)?;
    let item = items.set_smart(&id, query)?;
    items.sync_mirror();
    Ok(item)
}

/// Makes a front or back page of a book (see `create_matter`).
#[tauri::command]
pub fn create_matter(
    state: State<AppState>,
    book_id: String,
    slot: String,
    name: String,
) -> Result<Artifact, Error> {
    let mut items = unlocked(&state)?;
    let item = items.create_matter(&book_id, &slot, &name)?;
    items.sync_mirror();
    Ok(item)
}

/// Sets or clears the cover image of a folder inside a book.
#[tauri::command]
pub fn set_cover(
    state: State<AppState>,
    id: String,
    blob_id: Option<String>,
) -> Result<Artifact, Error> {
    let mut items = unlocked(&state)?;
    let item = items.set_cover(&id, blob_id)?;
    items.sync_mirror();
    Ok(item)
}

#[tauri::command]
pub fn set_property(
    state: State<AppState>,
    id: String,
    key: String,
    value: serde_json::Value,
) -> Result<Artifact, Error> {
    let mut items = unlocked(&state)?;
    let item = items.set_property(&id, &key, value)?;
    items.sync_mirror();
    Ok(item)
}

#[tauri::command]
pub fn set_pinned(state: State<AppState>, id: String, pinned: bool) -> Result<Artifact, Error> {
    let mut items = unlocked(&state)?;
    let item = items.set_pinned(&id, pinned)?;
    items.sync_mirror();
    Ok(item)
}

#[tauri::command]
pub fn set_template(state: State<AppState>, id: String, template: bool) -> Result<Artifact, Error> {
    let mut items = unlocked(&state)?;
    let item = items.set_template(&id, template)?;
    items.sync_mirror();
    Ok(item)
}

#[tauri::command]
pub fn create_from_template(
    state: State<AppState>,
    template_id: String,
    parent_id: Option<String>,
    fill: Option<Vec<(String, String)>>,
) -> Result<Artifact, Error> {
    let mut items = unlocked(&state)?;
    let item = items.from_template(&template_id, parent_id, &fill.unwrap_or_default())?;
    items.sync_mirror();
    Ok(item)
}

#[tauri::command]
pub fn duplicate_artifact(state: State<AppState>, id: String) -> Result<Artifact, Error> {
    let mut items = unlocked(&state)?;
    let item = items.duplicate(&id)?;
    items.sync_mirror();
    Ok(item)
}

#[derive(serde::Serialize)]
pub struct BuiltinTemplate {
    id: String,
    name: String,
    text: String,
}

/// What each built-in template starts with, so the Templates page can show it as a real page.
#[tauri::command]
pub fn builtin_templates() -> Result<Vec<BuiltinTemplate>, Error> {
    crate::core::starter::TEMPLATE_KINDS
        .iter()
        .map(|kind| {
            let (name, _, text) = crate::core::starter::template(kind)?;
            Ok(BuiltinTemplate {
                id: format!("builtin:{kind}"),
                name,
                text,
            })
        })
        .collect()
}

#[tauri::command]
pub fn seal_document(
    state: State<AppState>,
    summary: String,
    contents: String,
) -> Result<crate::core::seal::Sealed, Error> {
    drop(unlocked(&state)?);
    if summary.len() > 2000 || contents.len() > 200_000 {
        return Err(Error::Io("document too large to seal".into()));
    }
    let dir = crate::state::held(&state.places)
        .as_ref()
        .map(|p| p.config_dir.clone())
        .ok_or_else(|| Error::Io("no config folder".into()))?;
    crate::core::seal::seal(&dir, &summary, &contents)
}

#[tauri::command]
pub fn check_seal(
    state: State<AppState>,
    text: String,
) -> Result<Option<crate::core::seal::Checked>, Error> {
    drop(unlocked(&state)?);
    if text.len() > 4000 {
        return Ok(None);
    }
    let dir = crate::state::held(&state.places)
        .as_ref()
        .map(|p| p.config_dir.clone())
        .ok_or_else(|| Error::Io("no config folder".into()))?;
    Ok(crate::core::seal::check(&dir, &text))
}
