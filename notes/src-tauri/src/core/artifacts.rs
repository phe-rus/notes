use crate::core::crypto::random_hex_id;
use crate::core::model::position::between;
use crate::core::model::{now, Artifact, Kind};
use crate::core::notebook::Notebook;
use crate::error::Error;

const ALL_NOTES: &str = "all";
/// How long a deleted item waits (spec 0002: 30 days, from the settings document
/// once that exists) plus one day of margin for clocks that disagree.
const RETENTION_MS: u64 = (30 + 1) * 24 * 60 * 60 * 1000;

/// Debug builds can shorten the wait to check the purge in a real window.
fn retention_ms() -> u64 {
    #[cfg(debug_assertions)]
    if let Some(ms) = std::env::var("NOTABLES_TRASH_RETENTION_MS")
        .ok()
        .and_then(|v| v.parse().ok())
    {
        return ms;
    }

    RETENTION_MS
}

/// Every note and folder, with its place in the tree. With a notebook attached
/// each one is a sealed document and the disk is the truth: a change is written,
/// read back, and only then kept. Without one it all stays in memory.
pub struct Artifacts {
    items: Vec<Artifact>,
    next: u64,
    store: Option<Notebook>,
    /// Where the mirror remembers what it wrote (in the app config folder).
    mirror: Option<std::path::PathBuf>,
}

impl Default for Artifacts {
    fn default() -> Self {
        Self {
            items: Artifact::defaults(),
            next: 1,
            store: None,
            mirror: None,
        }
    }
}

impl Artifacts {
    /// Turns the readable mirror on: `manifest` is the file that lists what it wrote.
    pub fn set_mirror(&mut self, manifest: std::path::PathBuf) {
        self.mirror = Some(manifest);
    }

    /// Rebuilds the readable copy beside `.notes/`. A failure is logged, never fatal:
    /// the sealed notes are the truth and the mirror is rebuilt on the next change.
    pub fn sync_mirror(&self) {
        if let (Some(store), Some(manifest)) = (&self.store, &self.mirror) {
            if let Err(error) = crate::core::mirror::sync(store.root(), &self.list(), manifest) {
                eprintln!("mirror not updated: {error}");
            }
        }
    }

    /// Reads back edits made to the readable files outside the app. Returns how many
    /// notes changed. Call it when the app starts and when its window is shown again.
    pub fn pull_mirror(&mut self) -> usize {
        let (Some(store), Some(manifest)) = (&self.store, &self.mirror) else {
            return 0;
        };
        let edits = crate::core::mirror::detect(store.root(), &self.list(), manifest);
        let mut changed = 0;
        crate::core::mirror::accepted(manifest, &edits);
        for edit in edits {
            let Some(read) = crate::core::markdown::read(&edit.content) else {
                continue;
            };
            let Ok(current) = self.get(&edit.id).cloned() else {
                continue;
            };
            if current.text == read.text {
                continue;
            }
            if self.update_body(&edit.id, &read.body, &read.text).is_ok() {
                if read.title != current.name {
                    let _ = self.rename(&edit.id, &read.title);
                }
                changed += 1;
            }
        }
        // The files are brought back in line with the notes, which also records what was read.
        self.sync_mirror();

        changed
    }

    /// Takes the notebook and reads the tree from it. A new notebook gets its
    /// first folder. A document that will not open is skipped and logged by id.
    pub fn attach(&mut self, notebook: Notebook) -> Result<(), Error> {
        let ids = notebook.note_ids()?;
        let mut items = Vec::new();
        for id in &ids {
            if notebook.is_tombstoned(id) {
                let _ = notebook.sweep(id);
                continue;
            }
            match read_doc(&notebook, id) {
                Ok(artifact) => items.push(artifact),
                Err(error) => eprintln!("note {id} skipped: {error}"),
            }
        }
        self.items = vec![Artifact::root(ALL_NOTES, "All notes", "G")];
        self.items.extend(items);
        self.store = Some(notebook);
        if ids.is_empty() {
            crate::core::starter::seed(self)?;
        }
        self.purge_due(now(), retention_ms())?;
        self.pull_mirror();

        Ok(())
    }

    /// Keeps an attachment and returns its id. Without a notebook there is nowhere to keep it.
    pub fn save_blob(&self, bytes: &[u8]) -> Result<String, Error> {
        self.store
            .as_ref()
            .ok_or(Error::NotANotebook)?
            .save_blob(bytes)
    }

    pub fn load_blob(&self, id: &str) -> Result<Vec<u8>, Error> {
        self.store
            .as_ref()
            .ok_or(Error::NotANotebook)?
            .load_blob(id)
    }

    /// The live items in tree order: siblings by position, then id.
    /// The open notebook, for the commands that work on the key itself.
    pub fn notebook(&self) -> Option<&Notebook> {
        self.store.as_ref()
    }

    pub fn list(&self) -> Vec<Artifact> {
        let mut live: Vec<_> = self
            .items
            .iter()
            .filter(|artifact| artifact.trashed_at.is_none())
            .cloned()
            .collect();
        live.sort_by(|a, b| (&a.position, &a.id).cmp(&(&b.position, &b.id)));

        live
    }

    /// A new id: a notebook note id when there is a store, else a counter.
    fn new_id(&mut self) -> Result<String, Error> {
        if let Some(store) = &self.store {
            return store.create_note();
        }
        self.next += 1;

        Ok(format!("artifact-{}", self.next - 1))
    }

    /// Keeps `artifact`: seals it to disk and reads it back when there is a
    /// store, then puts what came back in the list, so a save that did not
    /// land shows at once instead of later.
    fn commit(&mut self, artifact: Artifact) -> Result<Artifact, Error> {
        let kept = match &self.store {
            Some(store) => {
                let json = serde_json::to_vec(&artifact.to_doc()).map_err(|_| Error::Seal)?;
                store.save_snapshot(&artifact.id, &json)?;
                read_doc(store, &artifact.id)?
            }
            None => artifact,
        };
        match self.items.iter_mut().find(|item| item.id == kept.id) {
            Some(slot) => *slot = kept.clone(),
            None => self.items.push(kept.clone()),
        }

        Ok(kept)
    }

    fn get(&self, id: &str) -> Result<&Artifact, Error> {
        self.items
            .iter()
            .find(|artifact| artifact.id == id && artifact.trashed_at.is_none())
            .ok_or(Error::NotFound)
    }

    /// The position that puts something last among the children of `parent_id`,
    /// or just before `before_id` when that is given.
    fn position_in(
        &self,
        parent_id: Option<&str>,
        before_id: Option<&str>,
        skip: &str,
    ) -> Result<String, Error> {
        let mut siblings: Vec<&Artifact> = self
            .items
            .iter()
            .filter(|a| {
                a.trashed_at.is_none() && a.id != skip && a.parent_id.as_deref() == parent_id
            })
            .collect();
        siblings.sort_by(|a, b| (&a.position, &a.id).cmp(&(&b.position, &b.id)));
        let at = match before_id {
            Some(before_id) => siblings
                .iter()
                .position(|a| a.id == before_id)
                .ok_or(Error::NotFound)?,
            None => siblings.len(),
        };
        let before = at
            .checked_sub(1)
            .map(|index| siblings[index].position.as_str());
        let after = siblings.get(at).map(|a| a.position.as_str());

        Ok(between(before, after))
    }

    pub fn create(
        &mut self,
        name: &str,
        kind: Kind,
        parent_id: Option<String>,
    ) -> Result<Artifact, Error> {
        let name = clean(name)?;
        if let Some(parent_id) = &parent_id {
            self.ensure_exists(parent_id)?;
        }
        let position = self.position_in(parent_id.as_deref(), None, "")?;
        let artifact = Artifact {
            id: self.new_id()?,
            name,
            kind,
            parent_id,
            updated_at: now(),
            body: String::new(),
            text: String::new(),
            position,
            trashed_at: None,
            trash_batch_id: None,
        };

        self.commit(artifact)
    }

    pub fn rename(&mut self, id: &str, name: &str) -> Result<Artifact, Error> {
        ensure_editable(id)?;
        let name = clean(name)?;
        let mut artifact = self.get(id)?.clone();
        artifact.name = name;
        artifact.updated_at = now();

        self.commit(artifact)
    }

    /// Replaces a note's text and marks it changed.
    pub fn update_body(&mut self, id: &str, body: &str, text: &str) -> Result<Artifact, Error> {
        ensure_editable(id)?;
        let mut artifact = self.get(id)?.clone();
        artifact.body = body.to_owned();
        artifact.text = text.to_owned();
        artifact.updated_at = now();

        self.commit(artifact)
    }

    /// Moves an item and what is inside it to the trash as one batch. Nothing is erased.
    pub fn delete(&mut self, id: &str) -> Result<(), Error> {
        ensure_editable(id)?;
        self.ensure_exists(id)?;
        let stamp = now();
        let batch = random_hex_id()?;
        for doomed in self.descendants(id) {
            let mut artifact = self.get(&doomed)?.clone();
            artifact.trashed_at = Some(stamp);
            artifact.trash_batch_id = Some(batch.clone());
            self.commit(artifact)?;
        }

        Ok(())
    }

    /// One note's body, read from its file: the editor asks for it when the note opens.
    pub fn body_of(&self, id: &str) -> Result<String, Error> {
        let artifact = self.get(id)?;
        match &self.store {
            Some(store) => Ok(read_doc(store, id)?.body),
            None => Ok(artifact.body.clone()),
        }
    }

    /// What is in the trash, newest first.
    pub fn list_trashed(&self) -> Vec<Artifact> {
        let mut trashed: Vec<_> = self
            .items
            .iter()
            .filter(|artifact| artifact.trashed_at.is_some())
            .cloned()
            .collect();
        trashed.sort_by(|a, b| (b.trashed_at, &a.id).cmp(&(a.trashed_at, &b.id)));

        trashed
    }

    /// Brings back everything trashed in the same action as `id`, and only that.
    /// An item whose folder is still in the trash comes back at the top level.
    pub fn restore(&mut self, id: &str) -> Result<Vec<Artifact>, Error> {
        let item = self
            .items
            .iter()
            .find(|a| a.id == id && a.trashed_at.is_some())
            .ok_or(Error::NotFound)?;
        let batch = item.trash_batch_id.clone();
        let back: Vec<String> = self
            .items
            .iter()
            .filter(|a| {
                a.trashed_at.is_some()
                    && (a.id == id || (batch.is_some() && a.trash_batch_id == batch))
            })
            .map(|a| a.id.clone())
            .collect();
        let mut restored = Vec::new();
        for back_id in &back {
            let mut artifact = self
                .items
                .iter()
                .find(|a| &a.id == back_id)
                .ok_or(Error::NotFound)?
                .clone();
            let home_is_live = artifact.parent_id.as_ref().is_none_or(|parent| {
                back.contains(parent)
                    || self
                        .items
                        .iter()
                        .any(|a| &a.id == parent && a.trashed_at.is_none())
            });
            if !home_is_live {
                artifact.parent_id = None;
                artifact.position = self.position_in(None, None, back_id)?;
            }
            artifact.trashed_at = None;
            artifact.trash_batch_id = None;
            artifact.updated_at = now();
            restored.push(self.commit(artifact)?);
        }

        Ok(restored)
    }

    /// Purges what has sat in the trash longer than `retention_ms`: a tombstone
    /// replaces its files for good. A folder with a live item inside stays.
    /// Returns how many were purged.
    pub fn purge_due(&mut self, now: u64, retention_ms: u64) -> Result<usize, Error> {
        let Some(store) = &self.store else {
            return Ok(0);
        };
        let due: Vec<String> = self
            .items
            .iter()
            .filter(|a| {
                a.trashed_at
                    .is_some_and(|at| now.saturating_sub(at) > retention_ms)
            })
            .filter(|a| {
                !self.items.iter().any(|c| {
                    c.trashed_at.is_none() && c.parent_id.as_deref() == Some(a.id.as_str())
                })
            })
            .map(|a| a.id.clone())
            .collect();
        for id in &due {
            store.purge(id)?;
        }
        self.items.retain(|a| !due.contains(&a.id));

        Ok(due.len())
    }

    /// Anything can hold children: an artifact is a branch once it has some.
    fn ensure_exists(&self, id: &str) -> Result<(), Error> {
        self.get(id).map(|_| ())
    }

    /// Moves `id` under `parent_id`, placed before `before_id` among its new
    /// siblings, or last when `before_id` is `None`. Only this item's own
    /// `parentId` and `position` change.
    pub fn move_to(
        &mut self,
        id: &str,
        parent_id: Option<String>,
        before_id: Option<String>,
    ) -> Result<Artifact, Error> {
        ensure_editable(id)?;
        self.ensure_exists(id)?;
        if let Some(parent_id) = &parent_id {
            self.ensure_exists(parent_id)?;
            if self.descendants(id).contains(parent_id) {
                return Err(Error::Cycle);
            }
        }
        if let Some(before_id) = &before_id {
            let before = self.get(before_id)?;
            if before.parent_id != parent_id || before_id == id {
                return Err(Error::Cycle);
            }
        }
        let position = self.position_in(parent_id.as_deref(), before_id.as_deref(), id)?;
        let mut artifact = self.get(id)?.clone();
        artifact.parent_id = parent_id;
        artifact.position = position;
        artifact.updated_at = now();

        self.commit(artifact)
    }

    fn descendants(&self, id: &str) -> Vec<String> {
        let mut found = vec![id.to_owned()];
        let mut index = 0;
        while index < found.len() {
            let parent = found[index].clone();
            let children = self
                .items
                .iter()
                .filter(|artifact| {
                    artifact.trashed_at.is_none()
                        && artifact.parent_id.as_deref() == Some(parent.as_str())
                })
                .map(|artifact| artifact.id.clone());
            found.extend(children);
            index += 1;
        }

        found
    }
}

fn read_doc(store: &Notebook, id: &str) -> Result<Artifact, Error> {
    let bytes = store.load_snapshot(id)?.ok_or(Error::NotFound)?;
    let doc = serde_json::from_slice(&bytes).map_err(|_| Error::Damaged)?;

    Ok(Artifact::from_doc(id, doc))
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
    fn any_artifact_can_hold_others() {
        let mut artifacts = Artifacts::default();
        let folder = artifacts
            .create("Reading", Kind::Folder, Some("basics".into()))
            .unwrap();
        let file = artifacts
            .create("Deep Work", Kind::File, Some(folder.id.clone()))
            .unwrap();
        assert_eq!(file.parent_id.as_deref(), Some(folder.id.as_str()));
        // A file becomes a branch the moment it holds something.
        let inner = artifacts
            .create("Notes", Kind::File, Some(file.id.clone()))
            .unwrap();
        assert_eq!(inner.parent_id.as_deref(), Some(file.id.as_str()));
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

    #[test]
    fn moves_into_a_parent_and_before_a_sibling() {
        let mut artifacts = Artifacts::default();
        let a = artifacts.create("A", Kind::File, None).unwrap();
        let b = artifacts.create("B", Kind::File, None).unwrap();
        artifacts.move_to(&b.id, None, Some(a.id.clone())).unwrap();
        let names: Vec<_> = artifacts.list().into_iter().map(|a| a.name).collect();
        assert_eq!(names, ["All notes", "Basics", "B", "A"]);

        let moved = artifacts
            .move_to(&a.id, Some("basics".into()), None)
            .unwrap();
        assert_eq!(moved.parent_id.as_deref(), Some("basics"));
    }

    #[test]
    fn refuses_to_move_into_itself_or_protected() {
        let mut artifacts = Artifacts::default();
        let a = artifacts.create("A", Kind::File, None).unwrap();
        let b = artifacts
            .create("B", Kind::File, Some(a.id.clone()))
            .unwrap();
        assert!(matches!(
            artifacts.move_to(&a.id, Some(b.id), None),
            Err(Error::Cycle)
        ));
        assert!(matches!(
            artifacts.move_to(&a.id, Some(a.id.clone()), None),
            Err(Error::Cycle)
        ));
        assert!(matches!(
            artifacts.move_to("all", Some(a.id), None),
            Err(Error::Protected)
        ));
    }
}
