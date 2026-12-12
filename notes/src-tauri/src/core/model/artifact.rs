use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum PropertyType {
    Text,
    Number,
    Date,
    Checkbox,
    Select,
    Multiselect,
    Status,
    Url,
    /** When the note last changed; worked out from the note, never stored. */
    Edited,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct PropertyDefinition {
    pub id: String,
    pub name: String,
    pub kind: PropertyType,
    /** The choices of a select, multi-select or status property. */
    #[serde(default)]
    pub options: Vec<String>,
}

/// One rule of a database view: only rows whose property passes it are shown.
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct DatabaseFilter {
    /** A property id, or "name". */
    pub property: String,
    pub op: String,
    #[serde(default)]
    pub value: String,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DatabaseConfig {
    pub properties: Vec<PropertyDefinition>,
    pub view: String,
    #[serde(default)]
    pub sort_by: Option<String>,
    #[serde(default)]
    pub descending: bool,
    #[serde(default)]
    pub filter: String,
    /** The select or status property a board view is grouped by. */
    #[serde(default)]
    pub group_by: Option<String>,
    /** Rules every shown row must pass. */
    #[serde(default)]
    pub filters: Vec<DatabaseFilter>,
    #[serde(default = "enabled")]
    pub enabled: bool,
}
fn enabled() -> bool {
    true
}

/// A folder that is a book (spec 0009). Its notes are the chapters, in sibling order.
#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct BookConfig {
    pub title: String,
    #[serde(default)]
    pub pen_name: String,
    #[serde(default = "novel")]
    pub kind: String,
    #[serde(default)]
    pub synopsis: String,
    /// How the book reaches readers: "serial" (a note at a time as each is ready) or "all" (together).
    #[serde(default = "serial")]
    pub release_mode: String,
    /// For a serial release: "ready" (as soon as one is marked Ready), "daily" or "weekly".
    #[serde(default = "ready")]
    pub release_cadence: String,
    /// How many notes at the start are free to read. Never fewer than three.
    #[serde(default = "three")]
    pub free_count: u32,
    /// An optional link for readers who want to support the author. Must be https.
    #[serde(default)]
    pub support_link: String,
    /// Whether the reader numbers the notes in the Manuscript. Off unless the author wants it.
    #[serde(default)]
    pub numbered: bool,
    #[serde(default)]
    pub subtitle: String,
    /// The series the book belongs to, and its place in it.
    #[serde(default)]
    pub series: String,
    #[serde(default)]
    pub series_number: Option<u32>,
    #[serde(default)]
    pub genres: Vec<String>,
    #[serde(default)]
    pub tags: Vec<String>,
    /// What a reader should know before starting, such as "Graphic violence".
    #[serde(default)]
    pub warnings: Vec<String>,
    #[serde(default)]
    pub language: String,
    #[serde(default)]
    pub cover_blob_id: Option<String>,
    #[serde(default)]
    pub levels: Vec<String>,
    #[serde(default = "ltr")]
    pub direction: String,
    #[serde(default)]
    pub originality: Option<Originality>,
    #[serde(default)]
    pub credits: Vec<BookCredit>,
    #[serde(default)]
    pub source_blob_id: Option<String>,
    #[serde(default)]
    pub source_format: Option<String>,
    #[serde(default)]
    pub imported: bool,
}
fn serial() -> String {
    "serial".into()
}
fn ready() -> String {
    "ready".into()
}
fn three() -> u32 {
    3
}
fn novel() -> String {
    "novel".into()
}
fn ltr() -> String {
    "ltr".into()
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Originality {
    /// own, publicDomain or permission.
    pub basis: String,
    #[serde(default)]
    pub source: Option<String>,
    #[serde(default)]
    pub proof_blob_id: Option<String>,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct BookCredit {
    #[serde(default)]
    pub blob_id: Option<String>,
    pub text: String,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Kind {
    Folder,
    File,
}

#[derive(Clone, Debug)]
pub struct Artifact {
    pub id: String,
    pub name: String,
    pub kind: Kind,
    pub parent_id: Option<String>,
    /// When it last changed, in milliseconds since the Unix epoch.
    pub updated_at: u64,
    /// The note's Lexical JSON. Never in the list: `get_artifact_body` loads it when the note opens.
    pub body: String,
    /// What the note says as plain lines, set by the editor on every save, for
    /// previews, search and #tags until Rust can read the body itself (spec 0002).
    pub text: String,
    /// Where it sits among its siblings: a fractional position (spec 0002).
    pub position: String,
    /// Set when it was deleted; it stays on disk until the purge.
    pub trashed_at: Option<u64>,
    /// Everything deleted in one action shares this id, and restore acts on it.
    pub trash_batch_id: Option<String>,
    pub database: Option<DatabaseConfig>,
    pub book: Option<BookConfig>,
    pub props: BTreeMap<String, serde_json::Value>,
    pub is_template: bool,
    /// Kept at the top of the sidebar; a person's own choice, so it travels with the note.
    pub pinned: bool,
    pub sensitive: bool,
    /// Derived from reference nodes rather than stored twice.
    pub links: Vec<String>,
    pub history: HistoryCursor,
}

#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct HistoryCursor {
    pub parent_id: Option<String>,
    pub branch_id: String,
    pub branch_name: String,
}

impl Artifact {
    /// List consumers never need sensitive content to identify or open a note.
    /// Whether this item may appear in search, the graph, connections and previews. Sensitive items never do.
    pub fn feeds_views(&self) -> bool {
        !self.sensitive
    }

    pub fn listed(mut self) -> Self {
        if self.sensitive {
            self.text.clear();
            self.props.clear();
            self.links.clear();
        }
        self
    }
}

/// The most text of a note that travels with the list. Longer notes are cut here;
/// the whole body is read by `get_artifact_body` when the note opens.
const LISTED_TEXT_CHARS: usize = 8_000;

/// The #tags written in a note's text, once each, in order of appearance.
fn tags_in(text: &str) -> Vec<String> {
    let mut found: Vec<String> = Vec::new();
    let mut previous_is_space = true;
    let mut chars = text.char_indices().peekable();
    while let Some((at, c)) = chars.next() {
        if c == '#' && previous_is_space {
            let rest = &text[at + 1..];
            let len: usize = rest
                .chars()
                .take_while(|c| c.is_alphanumeric() || *c == '_' || *c == '-')
                .map(char::len_utf8)
                .sum();
            if len > 0 {
                let tag = format!("#{}", &rest[..len]);
                if !found.contains(&tag) {
                    found.push(tag);
                }
            }
        }
        previous_is_space = c.is_whitespace();
    }
    found
}

/// What leaves the Rust side for any artifact: bounded text, with the tags and
/// word count worked out from the whole text, and nothing of a sensitive note.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Wire<'a> {
    id: &'a str,
    name: &'a str,
    kind: &'a Kind,
    parent_id: &'a Option<String>,
    updated_at: u64,
    text: &'a str,
    tags: Vec<String>,
    words: usize,
    truncated: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    trashed_at: Option<u64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    trash_batch_id: &'a Option<String>,
    database: &'a Option<DatabaseConfig>,
    book: &'a Option<BookConfig>,
    props: BTreeMap<String, serde_json::Value>,
    is_template: bool,
    pinned: bool,
    sensitive: bool,
    links: &'a [String],
}

impl Serialize for Artifact {
    fn serialize<S: serde::Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        let hidden = self.sensitive;
        let full = if hidden { "" } else { self.text.as_str() };
        let cut = full.char_indices().nth(LISTED_TEXT_CHARS).map(|(at, _)| at);
        Wire {
            id: &self.id,
            name: &self.name,
            kind: &self.kind,
            parent_id: &self.parent_id,
            updated_at: self.updated_at,
            text: &full[..cut.unwrap_or(full.len())],
            tags: tags_in(full),
            words: full.split_whitespace().count(),
            truncated: cut.is_some(),
            trashed_at: self.trashed_at,
            trash_batch_id: &self.trash_batch_id,
            database: &self.database,
            book: &self.book,
            props: if hidden {
                BTreeMap::new()
            } else {
                self.props.clone()
            },
            is_template: self.is_template,
            pinned: self.pinned,
            sensitive: self.sensitive,
            links: if hidden { &[] } else { &self.links },
        }
        .serialize(serializer)
    }
}

/// What a document holds, as sealed in its snapshot. Interim: JSON, until the
/// document moves to Yjs, where `meta` becomes the `meta` map and `body` the text.
#[derive(Serialize, Deserialize)]
pub struct Doc {
    pub meta: Meta,
    pub body: String,
}

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Meta {
    pub name: String,
    pub kind: Kind,
    pub parent_id: Option<String>,
    pub position: String,
    pub updated_at: u64,
    #[serde(default)]
    pub text: String,
    #[serde(default)]
    pub trashed_at: Option<u64>,
    #[serde(default)]
    pub trash_batch_id: Option<String>,
    #[serde(default)]
    pub database: Option<DatabaseConfig>,
    #[serde(default)]
    pub book: Option<BookConfig>,
    #[serde(default)]
    pub props: BTreeMap<String, serde_json::Value>,
    #[serde(default)]
    pub is_template: bool,
    #[serde(default)]
    pub pinned: bool,
    #[serde(default)]
    pub sensitive: bool,
    #[serde(default)]
    pub history: HistoryCursor,
}

impl Artifact {
    pub fn to_doc(&self) -> Doc {
        Doc {
            meta: Meta {
                name: self.name.clone(),
                kind: self.kind,
                parent_id: self.parent_id.clone(),
                position: self.position.clone(),
                updated_at: self.updated_at,
                text: self.text.clone(),
                trashed_at: self.trashed_at,
                trash_batch_id: self.trash_batch_id.clone(),
                database: self.database.clone(),
                book: self.book.clone(),
                props: self.props.clone(),
                is_template: self.is_template,
                pinned: self.pinned,
                sensitive: self.sensitive,
                history: self.history.clone(),
            },
            body: self.body.clone(),
        }
    }

    pub fn from_doc(id: &str, doc: Doc) -> Artifact {
        let links = references(&doc.body);
        Artifact {
            id: id.to_owned(),
            name: doc.meta.name,
            kind: doc.meta.kind,
            parent_id: doc.meta.parent_id,
            updated_at: doc.meta.updated_at,
            body: doc.body,
            text: doc.meta.text,
            position: doc.meta.position,
            trashed_at: doc.meta.trashed_at,
            trash_batch_id: doc.meta.trash_batch_id,
            database: doc.meta.database,
            book: doc.meta.book,
            props: doc.meta.props,
            is_template: doc.meta.is_template,
            pinned: doc.meta.pinned,
            sensitive: doc.meta.sensitive,
            links,
            history: doc.meta.history,
        }
    }

    /// The two folders a notebook starts with. In a notebook on disk only
    /// Basics is real; All notes is the app's own view of everything.
    pub fn defaults() -> Vec<Artifact> {
        vec![
            Artifact::root("all", "All notes", "G"),
            Artifact::root("basics", "Basics", "V"),
        ]
    }

    pub fn root(id: &str, name: &str, position: &str) -> Artifact {
        Artifact {
            id: id.into(),
            name: name.into(),
            kind: Kind::Folder,
            parent_id: None,
            updated_at: now(),
            body: String::new(),
            text: String::new(),
            position: position.into(),
            trashed_at: None,
            trash_batch_id: None,
            database: None,
            book: None,
            props: Default::default(),
            is_template: false,
            pinned: false,
            sensitive: false,
            links: Vec::new(),
            history: Default::default(),
        }
    }
}

pub fn references(body: &str) -> Vec<String> {
    fn visit(node: &serde_json::Value, out: &mut Vec<String>) {
        if node.get("type").and_then(|v| v.as_str()) == Some("note-reference") {
            if let Some(id) = node.get("targetId").and_then(|v| v.as_str()) {
                if crate::core::notebook::valid_id(id) && !out.iter().any(|v| v == id) {
                    out.push(id.into());
                }
            }
        }
        if let Some(root) = node.get("root") {
            visit(root, out);
        }
        if let Some(children) = node.get("children").and_then(|v| v.as_array()) {
            for child in children {
                visit(child, out);
            }
        }
    }
    let mut out = Vec::new();
    if let Ok(node) = serde_json::from_str(body) {
        visit(&node, &mut out);
    }
    out
}

/// The current time in milliseconds since the Unix epoch.
pub fn now() -> u64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map_or(0, |elapsed| elapsed.as_millis() as u64)
}
