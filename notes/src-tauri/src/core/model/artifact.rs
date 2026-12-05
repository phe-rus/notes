use serde::{Deserialize, Serialize};

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Kind {
    Folder,
    File,
}

#[derive(Clone, Debug, Serialize)]
pub struct Artifact {
    pub id: String,
    pub name: String,
    pub kind: Kind,
    #[serde(rename = "parentId")]
    pub parent_id: Option<String>,
    /// When it last changed, in milliseconds since the Unix epoch.
    #[serde(rename = "updatedAt")]
    pub updated_at: u64,
    /// The note's text. Empty for a folder.
    pub body: String,
    /// Where it sits among its siblings: a fractional position (spec 0002).
    #[serde(skip)]
    pub position: String,
    /// Set when it was deleted. Nothing is erased yet; trash and purge are step 7.
    #[serde(skip)]
    pub trashed_at: Option<u64>,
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
    pub trashed_at: Option<u64>,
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
                trashed_at: self.trashed_at,
            },
            body: self.body.clone(),
        }
    }

    pub fn from_doc(id: &str, doc: Doc) -> Artifact {
        Artifact {
            id: id.to_owned(),
            name: doc.meta.name,
            kind: doc.meta.kind,
            parent_id: doc.meta.parent_id,
            updated_at: doc.meta.updated_at,
            body: doc.body,
            position: doc.meta.position,
            trashed_at: doc.meta.trashed_at,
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
            position: position.into(),
            trashed_at: None,
        }
    }
}

/// The current time in milliseconds since the Unix epoch.
pub fn now() -> u64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map_or(0, |elapsed| elapsed.as_millis() as u64)
}
