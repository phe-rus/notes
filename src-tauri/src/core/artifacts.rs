use crate::core::model::{Artifact, Kind};
use crate::error::Error;

const ALL_NOTES: &str = "all";

pub struct Artifacts {
    items: Vec<Artifact>,
    next: u64,
}

impl Default for Artifacts {
    fn default() -> Self {
        Self {
            items: Artifact::defaults(),
            next: 1,
        }
    }
}

impl Artifacts {
    pub fn list(&self) -> Vec<Artifact> {
        self.items.clone()
    }

    pub fn create(
        &mut self,
        name: &str,
        kind: Kind,
        parent_id: Option<String>,
    ) -> Result<Artifact, Error> {
        let name = clean(name)?;
        if let Some(parent_id) = &parent_id {
            self.ensure_folder(parent_id)?;
        }
        let artifact = Artifact {
            id: format!("artifact-{}", self.next),
            name,
            kind,
            parent_id,
        };
        self.next += 1;
        self.items.push(artifact.clone());

        Ok(artifact)
    }

    pub fn rename(&mut self, id: &str, name: &str) -> Result<Artifact, Error> {
        ensure_editable(id)?;
        let name = clean(name)?;
        let artifact = self
            .items
            .iter_mut()
            .find(|artifact| artifact.id == id)
            .ok_or(Error::NotFound)?;
        artifact.name = name;

        Ok(artifact.clone())
    }

    pub fn delete(&mut self, id: &str) -> Result<(), Error> {
        ensure_editable(id)?;
        if !self.items.iter().any(|artifact| artifact.id == id) {
            return Err(Error::NotFound);
        }
        let doomed = self.descendants(id);
        self.items.retain(|artifact| !doomed.contains(&artifact.id));

        Ok(())
    }

    fn ensure_folder(&self, id: &str) -> Result<(), Error> {
        let parent = self
            .items
            .iter()
            .find(|artifact| artifact.id == id)
            .ok_or(Error::NotFound)?;
        if parent.kind != Kind::Folder {
            return Err(Error::NotAFolder);
        }

        Ok(())
    }

    fn descendants(&self, id: &str) -> Vec<String> {
        let mut found = vec![id.to_owned()];
        let mut index = 0;
        while index < found.len() {
            let parent = found[index].clone();
            let children = self
                .items
                .iter()
                .filter(|artifact| artifact.parent_id.as_deref() == Some(parent.as_str()))
                .map(|artifact| artifact.id.clone());
            found.extend(children);
            index += 1;
        }

        found
    }
}

fn clean(name: &str) -> Result<String, Error> {
    let name = name.trim();
    if name.is_empty() {
        return Err(Error::EmptyName);
    }

    Ok(name.to_owned())
}

fn ensure_editable(id: &str) -> Result<(), Error> {
    if id == ALL_NOTES {
        return Err(Error::Protected);
    }

    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn starts_with_the_two_defaults() {
        let names: Vec<_> = Artifacts::default()
            .list()
            .into_iter()
            .map(|a| a.name)
            .collect();
        assert_eq!(names, ["All notes", "Basics"]);
    }

    #[test]
    fn creates_with_a_trimmed_name_and_a_new_id() {
        let mut artifacts = Artifacts::default();
        let first = artifacts.create("  Books ", Kind::Folder, None).unwrap();
        let second = artifacts.create("Budgets", Kind::Folder, None).unwrap();
        assert_eq!(first.name, "Books");
        assert_ne!(first.id, second.id);
        assert_eq!(artifacts.list().len(), 4);
    }

    #[test]
    fn rejects_an_empty_name() {
        let mut artifacts = Artifacts::default();
        assert!(matches!(
            artifacts.create("   ", Kind::File, None),
            Err(Error::EmptyName)
        ));
        assert!(matches!(
            artifacts.rename("basics", ""),
            Err(Error::EmptyName)
        ));
    }

    #[test]
    fn renames_and_deletes_basics() {
        let mut artifacts = Artifacts::default();
        assert_eq!(
            artifacts.rename("basics", "Journal").unwrap().name,
            "Journal"
        );
        artifacts.delete("basics").unwrap();
        assert_eq!(artifacts.list().len(), 1);
    }

    #[test]
    fn protects_all_notes() {
        let mut artifacts = Artifacts::default();
        assert!(matches!(
            artifacts.rename("all", "Mine"),
            Err(Error::Protected)
        ));
        assert!(matches!(artifacts.delete("all"), Err(Error::Protected)));
    }

    #[test]
    fn reports_a_missing_artifact() {
        let mut artifacts = Artifacts::default();
        assert!(matches!(
            artifacts.rename("nope", "X"),
            Err(Error::NotFound)
        ));
        assert!(matches!(artifacts.delete("nope"), Err(Error::NotFound)));
    }

    #[test]
    fn nests_files_and_folders_under_a_folder() {
        let mut artifacts = Artifacts::default();
        let folder = artifacts
            .create("Reading", Kind::Folder, Some("basics".into()))
            .unwrap();
        let file = artifacts
            .create("Deep Work", Kind::File, Some(folder.id.clone()))
            .unwrap();
        assert_eq!(file.parent_id.as_deref(), Some(folder.id.as_str()));
        assert!(matches!(
            artifacts.create("Nope", Kind::File, Some(file.id)),
            Err(Error::NotAFolder)
        ));
        assert!(matches!(
            artifacts.create("Lost", Kind::File, Some("missing".into())),
            Err(Error::NotFound)
        ));
    }

    #[test]
    fn deleting_a_folder_removes_everything_inside() {
        let mut artifacts = Artifacts::default();
        let folder = artifacts
            .create("Reading", Kind::Folder, Some("basics".into()))
            .unwrap();
        let sub = artifacts
            .create("2026", Kind::Folder, Some(folder.id.clone()))
            .unwrap();
        artifacts
            .create("Deep Work", Kind::File, Some(sub.id))
            .unwrap();
        artifacts.delete(&folder.id).unwrap();
        let names: Vec<_> = artifacts.list().into_iter().map(|a| a.name).collect();
        assert_eq!(names, ["All notes", "Basics"]);
    }
}
