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
}

/// The current time in milliseconds since the Unix epoch.
pub fn now() -> u64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map_or(0, |elapsed| elapsed.as_millis() as u64)
}

impl Artifact {
    pub fn defaults() -> Vec<Artifact> {
        vec![
            Artifact::root("all", "All notes"),
            Artifact::root("basics", "Basics"),
        ]
    }

    fn root(id: &str, name: &str) -> Artifact {
        Artifact {
            id: id.into(),
            name: name.into(),
            kind: Kind::Folder,
            parent_id: None,
            updated_at: now(),
            body: String::new(),
        }
    }
}
