use crate::core::crypto::random_hex_id;
use crate::core::model::position::between;
use crate::core::model::{now, Artifact, Kind};
use crate::core::notebook::Notebook;
use crate::error::Error;

const ALL_NOTES: &str = "all";
/// Marks a welcome or introduction note: the only kind of note allowed at the top of the notebook.
const GUIDE_KEY: &str = "notables:guide";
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
    private: bool,
    history_last: std::collections::HashMap<String, u64>,
    history_policy: crate::core::notebook::history::HistoryPolicy,
    search: crate::core::search::SearchIndex,
}

impl Default for Artifacts {
    fn default() -> Self {
        Self {
            items: Artifact::defaults(),
            next: 1,
            store: None,
            mirror: None,
            private: false,
            history_last: Default::default(),
            history_policy: Default::default(),
            search: Default::default(),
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
        if self.private {
            return;
        }
        if let (Some(store), Some(manifest)) = (&self.store, &self.mirror) {
            if let Err(error) =
                crate::core::mirror::sync(store.root(), &self.list(), manifest, store)
            {
                eprintln!("mirror not updated: {error}");
            }
        }
    }

    /// Reads back edits made to the readable files outside the app. Returns how many
    /// notes changed. Call it when the app starts and when its window is shown again.
    pub fn pull_mirror(&mut self) -> usize {
        if self.private {
            return 0;
        }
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
        self.private = notebook.private()?;
        self.history_policy = notebook.history_policy()?;
        self.history_last.clear();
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
        self.search = Default::default();
        for item in &self.items {
            self.search.upsert(item);
        }
        self.store = Some(notebook);
        if ids.is_empty() {
            crate::core::starter::seed(self)?;
        }
        self.purge_due(now(), retention_ms())?;
        self.pull_mirror();

        Ok(())
    }

    pub fn reading_state(&self, book_id: &str) -> Result<Option<serde_json::Value>, Error> {
        self.store
            .as_ref()
            .ok_or(Error::NotANotebook)?
            .reading_state(book_id)
    }

    pub fn set_reading_state(&self, book_id: &str, state: &serde_json::Value) -> Result<(), Error> {
        let store = self.store.as_ref().ok_or(Error::NotANotebook)?;
        if store.read_only() {
            return Err(Error::ReadOnly);
        }
        store.set_reading_state(book_id, state)
    }

    pub fn private(&self) -> bool {
        self.private
    }

    pub fn set_private(&mut self, private: bool) -> Result<(), Error> {
        let store = self.store.as_ref().ok_or(Error::NotANotebook)?;
        if store.read_only() {
            return Err(Error::ReadOnly);
        }
        let manifest = self.mirror.as_ref().ok_or(Error::NotANotebook)?;
        if private {
            crate::core::mirror::remove_generated(store.root(), manifest)?;
        }
        store.set_private(private)?;
        self.private = private;
        if !private {
            crate::core::mirror::sync(store.root(), &self.list(), manifest, store)?;
        }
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
    fn commit(&mut self, mut artifact: Artifact) -> Result<Artifact, Error> {
        self.checkpoint_before(&mut artifact)?;
        let mut kept = match &self.store {
            Some(store) => {
                let json = serde_json::to_vec(&artifact.to_doc()).map_err(|_| Error::Seal)?;
                store.save_snapshot(&artifact.id, &json)?;
                read_doc(store, &artifact.id)?
            }
            None => artifact,
        };
        kept.links = crate::core::model::references(&kept.body);
        self.search.upsert(&kept);
        match self.items.iter_mut().find(|item| item.id == kept.id) {
            Some(slot) => *slot = kept.clone(),
            None => self.items.push(kept.clone()),
        }

        Ok(kept)
    }

    fn checkpoint_before(&mut self, next: &mut Artifact) -> Result<(), Error> {
        let Some(store) = &self.store else {
            return Ok(());
        };
        let Some(previous) = self
            .items
            .iter()
            .find(|a| a.id == next.id && a.kind == Kind::File)
        else {
            return Ok(());
        };
        if (previous.body == next.body && previous.name == next.name)
            || (previous.body.is_empty() && previous.text.is_empty())
            || previous.history != next.history
        {
            return Ok(());
        }
        let last = match self.history_last.get(&next.id) {
            Some(at) => *at,
            None => store
                .list_versions(&next.id)?
                .first()
                .map_or(0, |v| v.captured_at),
        };
        self.history_last.insert(next.id.clone(), last);
        if now().saturating_sub(last) < self.history_policy.interval_minutes * 60_000 {
            return Ok(());
        }
        let unchanged = store.list_versions(&next.id)?.first().is_some_and(|v| {
            store
                .read_version(&next.id, &v.id)
                .is_ok_and(|saved| saved.body == previous.body && saved.name == previous.name)
        });
        if !unchanged {
            let version = store.capture_version(
                &next.id,
                &previous.name,
                &previous.body,
                &previous.text,
                "",
                false,
                &previous.history,
            )?;
            next.history = version.history.unwrap_or_default();
            next.history.parent_id = Some(version.id);
        }
        self.history_last.insert(next.id.clone(), now());
        store.clean_history(&self.history_policy)?;
        Ok(())
    }

    pub fn versions(
        &self,
        id: &str,
    ) -> Result<Vec<crate::core::notebook::history::VersionSummary>, Error> {
        self.get(id)?;
        self.store
            .as_ref()
            .ok_or(Error::NotANotebook)?
            .list_versions(id)
    }

    pub fn version(
        &self,
        id: &str,
        version_id: &str,
    ) -> Result<crate::core::notebook::history::Version, Error> {
        self.get(id)?;
        self.store
            .as_ref()
            .ok_or(Error::NotANotebook)?
            .read_version(id, version_id)
    }

    pub fn keep_version(&mut self, id: &str, label: &str) -> Result<(), Error> {
        let mut item = self.get(id)?.clone();
        let version = self
            .store
            .as_ref()
            .ok_or(Error::NotANotebook)?
            .capture_version(
                id,
                &item.name,
                &item.body,
                &item.text,
                label,
                true,
                &item.history,
            )?;
        item.history = version.history.unwrap_or_default();
        item.history.parent_id = Some(version.id);
        self.commit(item)?;
        self.history_last.insert(id.into(), now());
        Ok(())
    }

    pub fn history_cursor(&self, id: &str) -> Result<crate::core::model::HistoryCursor, Error> {
        Ok(self.get(id)?.history.clone())
    }

    pub fn branch_version(
        &mut self,
        id: &str,
        version_id: &str,
        name: &str,
    ) -> Result<Artifact, Error> {
        let name = clean(name)?;
        if name.chars().count() > 60 {
            return Err(Error::Io(
                "Use a branch name of 60 characters or fewer.".into(),
            ));
        }
        let version = self.version(id, version_id)?;
        self.keep_version(id, "Before branching")?;
        self.set_version_kept(id, version_id, true)?;
        let mut item = self.get(id)?.clone();
        item.history = crate::core::model::HistoryCursor {
            parent_id: Some(version.id),
            branch_id: random_hex_id()?,
            branch_name: name.clone(),
        };
        item.name = version.name;
        item.body = version.body;
        item.text = version.text;
        item.updated_at = now();
        let branch = self
            .store
            .as_ref()
            .ok_or(Error::NotANotebook)?
            .capture_version(
                id,
                &item.name,
                &item.body,
                &item.text,
                &name,
                true,
                &item.history,
            )?;
        item.history.parent_id = Some(branch.id);
        self.commit(item)
    }

    pub fn set_version_kept(&self, id: &str, version_id: &str, kept: bool) -> Result<(), Error> {
        let mut version = self.version(id, version_id)?;
        version.kept = kept;
        self.store
            .as_ref()
            .ok_or(Error::NotANotebook)?
            .write_version(id, &version)
    }

    pub fn restore_version(&mut self, id: &str, version_id: &str) -> Result<Artifact, Error> {
        let version = self.version(id, version_id)?;
        self.keep_version(id, "Before restore")?;
        let mut item = self.get(id)?.clone();
        item.name = version.name;
        item.body = version.body;
        item.text = version.text;
        item.updated_at = now();
        self.commit(item)
    }

    pub fn history_policy(&self) -> crate::core::notebook::history::HistoryPolicy {
        self.history_policy.clone()
    }

    pub fn search(
        &self,
        query: &str,
        filter: &crate::core::search::SearchFilter,
    ) -> crate::core::search::SearchResults {
        self.search.query(query, filter, &self.items)
    }

    pub fn configure_database(
        &mut self,
        id: &str,
        config: crate::core::model::DatabaseConfig,
    ) -> Result<Artifact, Error> {
        ensure_editable(id)?;
        let mut folder = self.get(id)?.clone();
        if folder.kind != Kind::Folder
            || !matches!(config.view.as_str(), "table" | "list" | "gallery" | "board")
            || config.properties.len() > 100
        {
            return Err(Error::Io(
                "Choose a folder and a supported database view.".into(),
            ));
        }
        let mut ids = std::collections::HashSet::new();
        for prop in &config.properties {
            if prop.id == "name"
                || prop.id.is_empty()
                || prop.id.len() > 64
                || prop.name.trim().is_empty()
                || prop.name.chars().count() > 120
                || !ids.insert(&prop.id)
            {
                return Err(Error::Io(
                    "Each property needs a unique ID and a name.".into(),
                ));
            }
            let mut seen = std::collections::HashSet::new();
            if prop.options.len() > 50
                || prop
                    .options
                    .iter()
                    .any(|o| o.trim().is_empty() || o.chars().count() > 60 || !seen.insert(o))
            {
                return Err(Error::Io(
                    "Choices must be different, short and not empty.".into(),
                ));
            }
            for row in self
                .items
                .iter()
                .filter(|a| a.parent_id.as_deref() == Some(id) && a.trashed_at.is_none())
            {
                if let Some(value) = row.props.get(&prop.id) {
                    validate_property(prop, value)?;
                }
            }
        }
        if config
            .sort_by
            .as_ref()
            .is_some_and(|key| key != "name" && !ids.contains(key))
        {
            return Err(Error::Io("Choose an existing sort property.".into()));
        }
        if config.filters.len() > 20
            || config.filters.iter().any(|f| {
                (f.property != "name" && !ids.contains(&f.property))
                    || !matches!(
                        f.op.as_str(),
                        "is" | "isnot" | "contains" | "gt" | "lt" | "empty" | "filled"
                    )
                    || f.value.chars().count() > 200
            })
        {
            return Err(Error::Io(
                "Each filter needs an existing property and a known test.".into(),
            ));
        }
        if let Some(group) = &config.group_by {
            use crate::core::model::PropertyType;
            let ok = config.properties.iter().any(|p| {
                &p.id == group && matches!(p.kind, PropertyType::Select | PropertyType::Status)
            });
            if !ok {
                return Err(Error::Io(
                    "Group a board by a select or status property.".into(),
                ));
            }
        }
        folder.database = Some(config);
        folder.updated_at = now();
        self.commit(folder)
    }

    /// Marks a folder as a book, or clears it (spec 0009, AC-1). The notes inside are untouched.
    pub fn set_book(
        &mut self,
        id: &str,
        book: Option<crate::core::model::BookConfig>,
    ) -> Result<Artifact, Error> {
        ensure_editable(id)?;
        let mut folder = self.get(id)?.clone();
        if folder.kind != Kind::Folder || id == "basics" {
            return Err(Error::Io("Only a folder you made can be a book.".into()));
        }
        if let Some(book) = &book {
            let kinds = ["novel", "lightNovel", "collection", "manga", "periodical"];
            let bases = ["own", "publicDomain", "permission"];
            if book.title.trim().is_empty()
                || book.title.chars().count() > 200
                || book.pen_name.chars().count() > 120
                || book.synopsis.chars().count() > 5_000
                || !matches!(book.release_mode.as_str(), "serial" | "all")
                || !matches!(book.release_cadence.as_str(), "ready" | "daily" | "weekly")
                || !(3..=10_000).contains(&book.free_count)
                || book.support_link.chars().count() > 300
                || (!book.support_link.is_empty() && !book.support_link.starts_with("https://"))
                || book.subtitle.chars().count() > 200
                || book.series.chars().count() > 200
                || [&book.genres, &book.tags, &book.warnings]
                    .iter()
                    .any(|l| l.len() > 30 || l.iter().any(|t| t.chars().count() > 60))
                || !kinds.contains(&book.kind.as_str())
                || !matches!(book.direction.as_str(), "ltr" | "rtl")
                || book.levels.len() > 4
                || book.credits.len() > 200
                || book
                    .originality
                    .as_ref()
                    .is_some_and(|o| !bases.contains(&o.basis.as_str()))
            {
                return Err(Error::Io(
                    "Check the book's title, kind and details.".into(),
                ));
            }
            let mut up = folder.parent_id.clone();
            while let Some(parent) = up {
                let Some(p) = self.items.iter().find(|a| a.id == parent) else {
                    break;
                };
                if p.book.is_some() {
                    return Err(Error::Io("A book cannot sit inside another book.".into()));
                }
                up = p.parent_id.clone();
            }
            if self.has_book_below(id) {
                return Err(Error::Io("A book cannot hold another book.".into()));
            }
        }
        folder.book = book;
        folder.updated_at = now();
        self.commit(folder)
    }

    /// A chapter's state (draft or ready) and free marker, kept as reserved keys (spec 0009, AC-2).
    pub fn set_chapter(
        &mut self,
        id: &str,
        state: Option<String>,
        free: Option<bool>,
    ) -> Result<Artifact, Error> {
        let mut row = self.get(id)?.clone();
        if row.kind != Kind::File {
            return Err(Error::Protected);
        }
        let mut up = row.parent_id.clone();
        let mut in_book = false;
        while let Some(parent) = up {
            let Some(p) = self.items.iter().find(|a| a.id == parent) else {
                break;
            };
            in_book |= p.book.is_some();
            up = p.parent_id.clone();
        }
        if !in_book {
            return Err(Error::Io("This note is not a chapter of a book.".into()));
        }
        if let Some(state) = state {
            match state.as_str() {
                "draft" => row.props.remove("notables:chapter-state"),
                "ready" => row
                    .props
                    .insert("notables:chapter-state".into(), serde_json::json!("ready")),
                _ => return Err(Error::Io("A chapter is a draft or ready.".into())),
            };
        }
        if let Some(free) = free {
            if free {
                row.props
                    .insert("notables:free".into(), serde_json::json!(true));
            } else {
                row.props.remove("notables:free");
            }
        }
        row.updated_at = now();
        self.commit(row)
    }

    fn has_book_below(&self, id: &str) -> bool {
        self.items
            .iter()
            .filter(|a| a.parent_id.as_deref() == Some(id) && a.trashed_at.is_none())
            .any(|a| a.book.is_some() || self.has_book_below(&a.id))
    }

    pub fn set_word_goal(&mut self, id: &str, words: Option<u32>) -> Result<Artifact, Error> {
        let mut row = self.get(id)?.clone();
        if row.kind != Kind::File {
            return Err(Error::Protected);
        }
        let key = "notables:word-goal";
        match words {
            Some(words) if words > 0 => {
                row.props.insert(key.into(), serde_json::json!(words));
            }
            _ => {
                row.props.remove(key);
            }
        }
        self.commit(row)
    }

    /// A note's page icon (one emoji), cover (a preset name), page width ("narrow", "wide") and small text ("1"). Empty text clears one.
    pub fn set_look(
        &mut self,
        id: &str,
        icon: Option<String>,
        cover: Option<String>,
        width: Option<String>,
        small: Option<String>,
        cover_image: Option<String>,
    ) -> Result<Artifact, Error> {
        let mut row = self.get(id)?.clone();
        if row.kind != Kind::File {
            return Err(Error::Protected);
        }
        for (key, value, limit) in [
            ("notables:icon", icon, 16),
            ("notables:cover", cover, 24),
            ("notables:width", width, 6),
            ("notables:small", small, 1),
            ("notables:coverimage", cover_image, 40),
        ] {
            let Some(value) = value else { continue };
            let value = value.trim().to_owned();
            if key == "notables:width" && !matches!(value.as_str(), "" | "narrow" | "wide") {
                return Err(Error::Protected);
            }
            if key == "notables:small" && !matches!(value.as_str(), "" | "1") {
                return Err(Error::Protected);
            }
            if key == "notables:coverimage" && !value.chars().all(|c| c.is_ascii_alphanumeric()) {
                return Err(Error::Protected);
            }
            if value.chars().count() > limit {
                return Err(Error::Protected);
            }
            if value.is_empty() {
                row.props.remove(key);
            } else {
                row.props.insert(key.into(), serde_json::json!(value));
            }
        }
        row.updated_at = now();
        self.commit(row)
    }

    /// The margin comments of a note: a JSON object of comment id to {text, at}. Empty clears them.
    pub fn set_comments(&mut self, id: &str, comments: String) -> Result<Artifact, Error> {
        let mut row = self.get(id)?.clone();
        if row.kind != Kind::File {
            return Err(Error::Protected);
        }
        let comments = comments.trim().to_owned();
        if comments.len() > 60_000 {
            return Err(Error::Protected);
        }
        if !comments.is_empty() {
            let parsed: serde_json::Value =
                serde_json::from_str(&comments).map_err(|_| Error::Protected)?;
            let ok = parsed.as_object().is_some_and(|all| {
                all.iter().all(|(key, entry)| {
                    key.len() <= 40
                        && key.chars().all(|c| c.is_ascii_alphanumeric() || c == '-')
                        && entry.get("text").is_some_and(|t| t.is_string())
                        && entry.get("at").is_some_and(|t| t.is_number())
                })
            });
            if !ok {
                return Err(Error::Protected);
            }
        }
        if comments.is_empty() || comments == "{}" {
            row.props.remove("notables:comments");
        } else {
            row.props.insert("notables:comments".into(), serde_json::json!(comments));
        }
        row.updated_at = now();
        self.commit(row)
    }

    /// How an invoice or receipt looks on paper: "layout|#accent|font". Empty clears it.
    pub fn set_paper(&mut self, id: &str, style: String) -> Result<Artifact, Error> {
        let mut row = self.get(id)?.clone();
        let doc = row.props.get("notables:doc").and_then(|v| v.as_str());
        if !matches!(doc, Some("invoice") | Some("receipt")) {
            return Err(Error::Protected);
        }
        let style = style.trim().to_owned();
        let clean = style.chars().all(|c| c.is_ascii_alphanumeric() || "#|-".contains(c));
        if style.len() > 40 || !clean {
            return Err(Error::Protected);
        }
        if style.is_empty() {
            row.props.remove("notables:paper");
        } else {
            row.props.insert("notables:paper".into(), serde_json::json!(style));
        }
        row.updated_at = now();
        self.commit(row)
    }

    /// Marks an invoice paid or unpaid (only notes made as invoices carry the mark).
    pub fn set_paid(&mut self, id: &str, paid: bool) -> Result<Artifact, Error> {
        let mut row = self.get(id)?.clone();
        if row.props.get("notables:doc").and_then(|v| v.as_str()) != Some("invoice") {
            return Err(Error::Protected);
        }
        if paid {
            row.props.insert("notables:paid".into(), serde_json::json!("yes"));
        } else {
            row.props.remove("notables:paid");
        }
        row.updated_at = now();
        self.commit(row)
    }

    /// A mind map exists only after its folder is explicitly opted in.
    pub fn start_mind_map(&mut self, id: &str) -> Result<Artifact, Error> {
        ensure_editable(id)?;
        let mut row = self.get(id)?.clone();
        if row.kind != Kind::Folder || row.sensitive {
            return Err(Error::Protected);
        }
        if row.props.get("notables:mindmap") == Some(&serde_json::json!(true)) {
            return Ok(row);
        }
        row.props
            .insert("notables:mindmap".into(), serde_json::json!(true));
        row.updated_at = now();
        self.commit(row)
    }

    /// A folder's saved search, so it shows the notes that match (like "#bills -paid") as well as its own.
    /// Empty text clears it.
    pub fn set_smart(&mut self, id: &str, query: String) -> Result<Artifact, Error> {
        ensure_editable(id)?;
        let mut row = self.get(id)?.clone();
        let query = query.trim().to_owned();
        if row.kind != Kind::Folder || row.sensitive || query.chars().count() > 200 {
            return Err(Error::Protected);
        }
        if query.is_empty() {
            row.props.remove("notables:smart");
        } else {
            row.props
                .insert("notables:smart".into(), serde_json::json!(query));
        }
        row.updated_at = now();
        self.commit(row)
    }

    pub fn set_property(
        &mut self,
        id: &str,
        key: &str,
        value: serde_json::Value,
    ) -> Result<Artifact, Error> {
        let mut row = self.get(id)?.clone();
        let schema = row
            .parent_id
            .as_ref()
            .and_then(|id| self.get(id).ok())
            .and_then(|p| p.database.as_ref())
            .ok_or(Error::NotFound)?;
        let prop = schema
            .properties
            .iter()
            .find(|p| p.id == key)
            .ok_or(Error::NotFound)?;
        validate_property(prop, &value)?;
        if value.is_null() {
            row.props.remove(key);
        } else {
            row.props.insert(key.into(), value);
        }
        row.updated_at = now();
        self.commit(row)
    }

    /// A page of the book that is not part of the story: a dedication, acknowledgments, an
    /// about-the-author page. It is an ordinary note in the book folder, marked with the slot it
    /// fills, so it is published in its place but never counted as a chapter. A named slot holds
    /// one note; "front" and "back" are for any other page.
    pub fn create_matter(
        &mut self,
        book_id: &str,
        slot: &str,
        name: &str,
    ) -> Result<Artifact, Error> {
        ensure_editable(book_id)?;
        let slots = [
            "copyright",
            "dedication",
            "epigraph",
            "foreword",
            "acknowledgments",
            "aboutAuthor",
            "alsoBy",
            "front",
            "back",
        ];
        if !slots.contains(&slot) || name.trim().is_empty() || name.chars().count() > 200 {
            return Err(Error::Io("Check the page's place and name.".into()));
        }
        if self.get(book_id)?.book.is_none() {
            return Err(Error::Io("Only a book has front and back pages.".into()));
        }
        let taken = self.items.iter().any(|a| {
            a.parent_id.as_deref() == Some(book_id)
                && a.props.get("notables:matter").and_then(|v| v.as_str()) == Some(slot)
        });
        if taken && slot != "front" && slot != "back" {
            return Err(Error::Io("That page is already in the book.".into()));
        }
        let made = self.create(name.trim(), Kind::File, Some(book_id.into()))?;
        let mut row = self.get(&made.id)?.clone();
        row.props
            .insert("notables:matter".into(), serde_json::json!(slot));
        row.updated_at = now();
        self.commit(row)
    }

    /// What an export of a book holds: the book's details and the chosen notes, in the order given.
    /// A note must sit inside the book, be unlocked of Sensitive, and not be deleted.
    pub fn export_pieces(
        &self,
        book_id: &str,
        ids: &[String],
    ) -> Result<(crate::core::model::BookConfig, Vec<crate::core::export::Piece>), Error> {
        let folder = self.get(book_id)?;
        let Some(book) = folder.book.clone() else {
            return Err(Error::Io("That folder is not a book.".into()));
        };
        let mut pieces = Vec::new();
        for id in ids {
            let note = self.get(id)?;
            let mut inside = false;
            let mut up = note.parent_id.clone();
            while let Some(parent) = up {
                if parent == book_id {
                    inside = true;
                    break;
                }
                up = self.get(&parent)?.parent_id.clone();
            }
            if note.kind != Kind::File || note.trashed_at.is_some() || !inside {
                return Err(Error::Io("A chosen note is not part of this book.".into()));
            }
            if note.sensitive {
                return Err(Error::Protected);
            }
            pieces.push(crate::core::export::Piece {
                name: note.name.clone(),
                text: note.text.clone(),
                slot: note.props.get("notables:matter").and_then(|v| v.as_str()).map(String::from),
            });
        }
        if pieces.is_empty() {
            return Err(Error::Io("Choose at least one note to export.".into()));
        }
        // No copyright page of the author's own: write a plain one, first among the pages.
        if !pieces.iter().any(|p| p.slot.as_deref() == Some("copyright")) {
            let year = 1970 + now() / 1000 / 31_556_952;
            pieces.insert(0, crate::core::export::auto_copyright(&book, year));
        }
        Ok((book, pieces))
    }

    /// A cover image for a folder inside a book (a volume, a part, whatever the author calls it).
    /// The id is a saved attachment; null removes it.
    pub fn set_cover(&mut self, id: &str, blob: Option<String>) -> Result<Artifact, Error> {
        ensure_editable(id)?;
        let mut folder = self.get(id)?.clone();
        if folder.kind != Kind::Folder {
            return Err(Error::Io("Only a folder can have a cover.".into()));
        }
        match blob {
            Some(blob) => folder
                .props
                .insert("notables:cover".into(), serde_json::json!(blob)),
            None => folder.props.remove("notables:cover"),
        };
        folder.updated_at = now();
        self.commit(folder)
    }

    /// Pins or unpins a note or folder to the top of the sidebar.
    pub fn set_pinned(&mut self, id: &str, pinned: bool) -> Result<Artifact, Error> {
        let mut item = self.get(id)?.clone();
        item.pinned = pinned;
        item.updated_at = now();
        self.commit(item)
    }

    pub fn set_template(&mut self, id: &str, template: bool) -> Result<Artifact, Error> {
        let mut item = self.get(id)?.clone();
        if item.kind != Kind::File || (template && item.sensitive) {
            return Err(Error::Protected);
        }
        item.is_template = template;
        item.updated_at = now();
        self.commit(item)
    }

    /// Marks a note, or a whole folder: a locked folder makes everything in it sensitive,
    /// and what is made or moved into it afterwards is too.
    pub fn set_sensitive(&mut self, id: &str, sensitive: bool) -> Result<Artifact, Error> {
        if self.get(id)?.kind == Kind::File {
            return self.mark_note(id, sensitive);
        }
        ensure_editable(id)?;
        for inside in self.descendants(id).into_iter().skip(1) {
            if self.get(&inside)?.kind == Kind::File {
                self.mark_note(&inside, sensitive)?;
            } else {
                let mut folder = self.get(&inside)?.clone();
                folder.sensitive = sensitive;
                self.commit(folder)?;
            }
        }
        let mut folder = self.get(id)?.clone();
        folder.sensitive = sensitive;
        folder.updated_at = now();

        self.commit(folder)
    }

    /// Whether `parent_id` is a locked folder, so what is put in it is sensitive too.
    fn locked_parent(&self, parent_id: Option<&str>) -> bool {
        parent_id
            .and_then(|id| self.get(id).ok())
            .is_some_and(|parent| parent.kind == Kind::Folder && parent.sensitive)
    }

    fn mark_note(&mut self, id: &str, sensitive: bool) -> Result<Artifact, Error> {
        let mut item = self.get(id)?.clone();
        if let Some(store) = &self.store {
            if store.read_only() {
                return Err(Error::ReadOnly);
            }
            if sensitive {
                if let Some(manifest) = &self.mirror {
                    crate::core::mirror::remove_note_generated(
                        store.root(),
                        manifest,
                        &item,
                        &self.list(),
                    )?;
                }
            }
        }
        item.sensitive = sensitive;
        if sensitive {
            item.is_template = false;
        }
        item.updated_at = now();
        self.commit(item)
    }

    /// A copy of a note beside the original: same body and look, named "… copy", not pinned or a template.
    pub fn duplicate(&mut self, id: &str) -> Result<Artifact, Error> {
        let source = self.get(id)?.clone();
        if source.kind != Kind::File || source.sensitive {
            return Err(Error::Protected);
        }
        let item = Artifact {
            id: self.new_id()?,
            name: format!("{} copy", source.name),
            kind: Kind::File,
            position: self.position_in(source.parent_id.as_deref(), None, "")?,
            parent_id: source.parent_id.clone(),
            updated_at: now(),
            body: source.body,
            text: source.text,
            database: None,
            book: None,
            props: source.props,
            is_template: false,
            pinned: false,
            sensitive: false,
            links: source.links,
            history: Default::default(),
            trashed_at: None,
            trash_batch_id: None,
        };
        self.commit(item)
    }

    pub fn from_template(
        &mut self,
        template_id: &str,
        parent_id: Option<String>,
        fill: &[(String, String)],
    ) -> Result<Artifact, Error> {
        let parent_id = match parent_id {
            Some(parent) => {
                self.ensure_exists(&parent)?;
                Some(parent)
            }
            None => Some(self.inbox_id()?),
        };
        let (name, body, text, props) = if let Some(kind) = template_id.strip_prefix("builtin:") {
            let (name, mut body, mut text) = crate::core::starter::template(kind)?;
            // Who a document is for and what it is, kept as note properties (a few known keys only).
            let mut props: std::collections::BTreeMap<String, serde_json::Value> = Default::default();
            for (from, to) in fill {
                let Some(key) = from.strip_prefix("@prop:") else { continue };
                if ["notables:doc", "notables:client", "notables:client-name"].contains(&key)
                    && !to.is_empty()
                    && to.chars().count() <= 80
                {
                    props.insert(key.into(), serde_json::json!(to));
                }
            }
            // Placeholder lines (business, number, date) are swapped for the real ones.
            for (from, to) in fill.iter().take(8) {
                if from.is_empty() || from.starts_with('@') || to.chars().count() > 300 {
                    continue;
                }
                let escaped = serde_json::to_string(to).map_err(|_| Error::Seal)?;
                body = body.replace(from, &escaped[1..escaped.len() - 1]);
                text = text.replace(from, to);
            }
            // The business logo (a small picture) goes right under the title.
            if let Some((_, logo)) = fill.iter().find(|(from, _)| from == "@logo") {
                body = with_logo(&body, logo).unwrap_or(body);
            }
            (name, body, text, props.into_iter().collect())
        } else {
            let source = self.get(template_id)?;
            if !source.is_template || source.sensitive {
                return Err(Error::Protected);
            }
            (
                source.name.clone(),
                source.body.clone(),
                source.text.clone(),
                source.props.clone(),
            )
        };
        let locked = self.locked_parent(parent_id.as_deref());
        let item = Artifact {
            id: self.new_id()?,
            name,
            kind: Kind::File,
            position: self.position_in(parent_id.as_deref(), None, "")?,
            parent_id,
            updated_at: now(),
            body,
            text,
            database: None,
            book: None,
            props,
            is_template: false,
            pinned: false,
            sensitive: locked,
            links: Vec::new(),
            history: Default::default(),
            trashed_at: None,
            trash_batch_id: None,
        };
        self.commit(item)
    }

    pub fn set_history_policy(
        &mut self,
        policy: crate::core::notebook::history::HistoryPolicy,
    ) -> Result<(), Error> {
        self.store
            .as_ref()
            .ok_or(Error::NotANotebook)?
            .set_history_policy(&policy)?;
        self.history_policy = policy;
        Ok(())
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

    /// Makes a folder or note. The top of the notebook holds folders only, so a note
    /// made with no parent goes into the Inbox folder (made when it is first needed).
    pub fn create(
        &mut self,
        name: &str,
        kind: Kind,
        parent_id: Option<String>,
    ) -> Result<Artifact, Error> {
        let parent_id = match (kind, parent_id) {
            (Kind::File, None) => Some(self.inbox_id()?),
            (_, parent) => parent,
        };
        self.create_at(name, kind, parent_id)
    }

    /// A welcome or introduction note. These are the one thing allowed at the top of
    /// the notebook, because they clear themselves once the person is done with them.
    pub fn create_guide(&mut self, name: &str) -> Result<Artifact, Error> {
        let made = self.create_at(name, Kind::File, None)?;
        let mut guide = self.get(&made.id)?.clone();
        guide.props.insert(GUIDE_KEY.into(), serde_json::json!(true));
        self.commit(guide)
    }

    /// The Inbox folder at the top of the notebook; it is made if it is not there.
    pub fn inbox_id(&mut self) -> Result<String, Error> {
        if let Some(found) = self.items.iter().find(|a| {
            a.kind == Kind::Folder
                && a.parent_id.is_none()
                && a.trashed_at.is_none()
                && a.id != ALL_NOTES
                && a.name.eq_ignore_ascii_case("Inbox")
        }) {
            return Ok(found.id.clone());
        }
        Ok(self.create_at("Inbox", Kind::Folder, None)?.id)
    }

    /// Puts every loose note at the top of the notebook into the Inbox, leaving guides
    /// where they are. Returns how many moved.
    pub fn tidy_top_level(&mut self) -> Result<usize, Error> {
        // A welcome note made before guides were marked is a guide too.
        let old_guides: Vec<String> = self
            .items
            .iter()
            .filter(|a| {
                a.kind == Kind::File
                    && a.parent_id.is_none()
                    && a.trashed_at.is_none()
                    && a.name == "Welcome to Notables"
                    && !a.props.contains_key(GUIDE_KEY)
            })
            .map(|a| a.id.clone())
            .collect();
        for id in old_guides {
            let mut guide = self.get(&id)?.clone();
            guide.props.insert(GUIDE_KEY.into(), serde_json::json!(true));
            self.commit(guide)?;
        }
        let loose: Vec<String> = self
            .items
            .iter()
            .filter(|a| {
                a.kind == Kind::File
                    && a.parent_id.is_none()
                    && a.trashed_at.is_none()
                    && !a.props.contains_key(GUIDE_KEY)
            })
            .map(|a| a.id.clone())
            .collect();
        if loose.is_empty() {
            return Ok(0);
        }
        let inbox = self.inbox_id()?;
        let mut moved = 0;
        for id in loose {
            if self.move_to(&id, Some(inbox.clone()), None).is_ok() {
                moved += 1;
            }
        }
        Ok(moved)
    }

    fn create_at(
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
        let locked = self.locked_parent(parent_id.as_deref());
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
            database: None,
            book: None,
            props: Default::default(),
            is_template: false,
            pinned: false,
            sensitive: locked,
            links: Vec::new(),
            history: Default::default(),
        };

        self.commit(artifact)
    }

    pub fn rename(&mut self, id: &str, name: &str) -> Result<Artifact, Error> {
        ensure_editable(id)?;
        let name = clean(name)?;
        let mut artifact = self.get(id)?.clone();
        if artifact.kind == Kind::File && artifact.name != name {
            artifact.body = renamed_body(&artifact.body, &name);
            let rest = artifact
                .text
                .split_once('\n')
                .map(|(_, rest)| rest)
                .unwrap_or("");
            artifact.text = if rest.is_empty() {
                name.clone()
            } else {
                format!("{name}\n{rest}")
            };
        }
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
        // Body and derived title commit together, including when the app exits
        // before the frontend's separate rename acknowledgement can finish.
        artifact.name = text
            .lines()
            .map(str::trim)
            .find(|line| !line.is_empty())
            .map(|line| line.chars().take(120).collect())
            .unwrap_or_else(|| "Untitled".into());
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

    /// Erases for good what was trashed in the same action as `id`: a tombstone
    /// replaces its files. Returns how many items went.
    pub fn erase(&mut self, id: &str) -> Result<usize, Error> {
        let item = self
            .items
            .iter()
            .find(|a| a.id == id && a.trashed_at.is_some())
            .ok_or(Error::NotFound)?;
        let batch = item.trash_batch_id.clone();
        let doomed: Vec<String> = self
            .items
            .iter()
            .filter(|a| {
                a.trashed_at.is_some()
                    && (a.id == id || (batch.is_some() && a.trash_batch_id == batch))
            })
            .map(|a| a.id.clone())
            .collect();

        let gone = self.purge_ids(doomed)?;
        // The Inbox is made for a loose note; once it is empty it goes too.
        let empty: Vec<String> = self
            .items
            .iter()
            .filter(|a| {
                a.kind == Kind::Folder
                    && a.parent_id.is_none()
                    && a.trashed_at.is_none()
                    && a.name.eq_ignore_ascii_case("Inbox")
                    && !self
                        .items
                        .iter()
                        .any(|c| c.parent_id.as_deref() == Some(a.id.as_str()))
            })
            .map(|a| a.id.clone())
            .collect();
        if let Some(store) = &self.store {
            for id in &empty {
                store.purge(id)?;
            }
        }
        self.items.retain(|a| !empty.contains(&a.id));

        Ok(gone)
    }

    /// Erases everything in the trash for good.
    pub fn empty_trash(&mut self) -> Result<usize, Error> {
        let doomed: Vec<String> = self
            .items
            .iter()
            .filter(|a| a.trashed_at.is_some())
            .map(|a| a.id.clone())
            .collect();

        self.purge_ids(doomed)
    }

    /// Purges trashed items. A folder with a live item inside stays, as in `purge_due`.
    fn purge_ids(&mut self, ids: Vec<String>) -> Result<usize, Error> {
        let due: Vec<String> =
            ids.into_iter()
                .filter(|id| {
                    !self.items.iter().any(|c| {
                        c.trashed_at.is_none() && c.parent_id.as_deref() == Some(id.as_str())
                    })
                })
                .collect();
        if let Some(store) = &self.store {
            for id in &due {
                store.purge(id)?;
            }
        }
        self.items.retain(|a| !due.contains(&a.id));

        Ok(due.len())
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
        } else {
            let item = self.get(id)?;
            if item.kind == Kind::File
                && item.parent_id.is_some()
                && !item.props.contains_key(GUIDE_KEY)
            {
                return Err(Error::Io("A note lives inside a folder.".into()));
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

        let moved = self.commit(artifact)?;
        // Put into a locked folder, it (and what it holds) becomes sensitive too.
        if !moved.sensitive && self.locked_parent(moved.parent_id.as_deref()) {
            return self.set_sensitive(&moved.id, true);
        }

        Ok(moved)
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

fn renamed_body(body: &str, name: &str) -> String {
    if body.is_empty() {
        return name.into();
    }
    if let Ok(mut json) = serde_json::from_str::<serde_json::Value>(body) {
        if let Some(children) = json
            .pointer_mut("/root/children")
            .and_then(|v| v.as_array_mut())
        {
            if let Some(title) = children
                .first_mut()
                .filter(|v| v.get("type").and_then(|v| v.as_str()) == Some("heading"))
            {
                title["children"] = serde_json::json!([crate::core::starter::text_node(name)]);
                return serde_json::to_string(&json).unwrap_or_else(|_| body.into());
            }
        }
        return body.into();
    }
    let rest = body.split_once('\n').map(|(_, rest)| rest).unwrap_or("");
    if rest.is_empty() {
        name.into()
    } else {
        format!("{name}\n{rest}")
    }
}

fn validate_property(
    prop: &crate::core::model::PropertyDefinition,
    value: &serde_json::Value,
) -> Result<(), Error> {
    use crate::core::model::PropertyType;
    if value.is_null() {
        return Ok(());
    }
    let allowed = |choice: &str| prop.options.is_empty() || prop.options.iter().any(|o| o == choice);
    let valid = match &prop.kind {
        PropertyType::Edited => false,
        PropertyType::Select | PropertyType::Status => value.as_str().is_some_and(allowed),
        PropertyType::Multiselect => value.as_array().is_some_and(|items| {
            items.len() <= 50 && items.iter().all(|item| item.as_str().is_some_and(allowed))
        }),
        PropertyType::Url => value.as_str().is_some_and(|url| {
            url.len() <= 2000
                && ["http://", "https://", "mailto:", "tel:"]
                    .iter()
                    .any(|scheme| url.starts_with(scheme))
        }),
        PropertyType::Text => value.as_str().is_some_and(|v| v.len() <= 10000),
        PropertyType::Number => value.as_f64().is_some_and(f64::is_finite),
        PropertyType::Checkbox => value.is_boolean(),
        PropertyType::Date => value.as_str().is_some_and(|date| {
            let bytes = date.as_bytes();
            if bytes.len() != 10
                || bytes[4] != b'-'
                || bytes[7] != b'-'
                || !bytes
                    .iter()
                    .enumerate()
                    .all(|(i, b)| i == 4 || i == 7 || b.is_ascii_digit())
            {
                return false;
            }
            let year = date[..4].parse::<u32>().unwrap_or(0);
            let month = date[5..7].parse::<usize>().unwrap_or(0);
            let day = date[8..].parse::<u32>().unwrap_or(0);
            let leap = year % 4 == 0 && (year % 100 != 0 || year % 400 == 0);
            let days = [
                0,
                31,
                if leap { 29 } else { 28 },
                31,
                30,
                31,
                30,
                31,
                31,
                30,
                31,
                30,
                31,
            ];
            year > 0 && month <= 12 && day > 0 && day <= days[month]
        }),
    };
    if valid {
        Ok(())
    } else {
        Err(Error::Io(
            "This value doesn't match the property's type.".into(),
        ))
    }
}

fn ensure_editable(id: &str) -> Result<(), Error> {
    if id == ALL_NOTES {
        return Err(Error::Protected);
    }

    Ok(())
}

#[cfg(test)]
mod tests;

/// `body` with a small picture block just after its first block (the title). A logo must be a
/// PNG or JPEG data URL of at most 200 KB; anything else leaves the note as it was.
fn with_logo(body: &str, logo: &str) -> Option<String> {
    let valid = (logo.starts_with("data:image/png;base64,") || logo.starts_with("data:image/jpeg;base64,"))
        && logo.len() <= 200_000;
    if !valid {
        return None;
    }
    let mime = logo[5..].split(';').next()?.to_owned();
    let mut json: serde_json::Value = serde_json::from_str(body).ok()?;
    let children = json.get_mut("root")?.get_mut("children")?.as_array_mut()?;
    if children.is_empty() {
        return None;
    }
    children.insert(
        1,
        serde_json::json!({
            "type": "image", "version": 1, "src": logo, "alt": "Logo", "blobId": "",
            "mime": mime, "caption": "", "width": 25, "align": "start"
        }),
    );
    serde_json::to_string(&json).ok()
}

impl Artifacts { pub fn books_store(&self)->Result<&Notebook,Error>{self.store.as_ref().ok_or(Error::NotANotebook)} }
