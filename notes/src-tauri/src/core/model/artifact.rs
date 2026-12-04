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
        }
    }
}
