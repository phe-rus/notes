use super::{FileKind, Notebook, Sealer};
use crate::{
    core::{
        books::{Document, Entry, Index},
        crypto::random_hex_id,
    },
    error::Error,
};
use std::fs;
impl Notebook {
    fn books_path(&self) -> std::path::PathBuf {
        self.store().join("books")
    }
    pub fn books_index(&self) -> Result<Index, Error> {
        let path = self.books_path().join("index.bin");
        match fs::read(path) {
            Ok(bytes) => {
                let (_, plain) = self.sealer().open("books-index-v1", &bytes)?;
                let mut index: Index =
                    serde_json::from_slice(&plain).map_err(|_| Error::Damaged)?;
                if index.version != 1 {
                    return Err(Error::ReadOnly);
                }
                if !index.sources.iter().any(|source| source.kind == "archive") {
                    index.sources.push(crate::core::books::default_archive());
                }
                Ok(index)
            }
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(Index::default()),
            Err(e) => Err(e.into()),
        }
    }
    pub fn books_save_index(&self, index: &Index) -> Result<(), Error> {
        if self.read_only() {
            return Err(Error::ReadOnly);
        }
        let bytes = serde_json::to_vec(index).map_err(|_| Error::Seal)?;
        if bytes.len() > 16_000_000 {
            return Err(Error::TooLarge);
        }
        let sealed = self
            .sealer()
            .seal(FileKind::Snapshot, "books-index-v1", &bytes)?;
        self.write_atomic(&self.books_path().join("index.bin"), &sealed)
    }
    pub fn books_document(&self, id: &str) -> Result<Document, Error> {
        if !super::valid_id(id) || !self.books_index()?.entries.iter().any(|e| e.id == id) {
            return Err(Error::NotFound);
        }
        let bytes = fs::read(self.books_path().join(id).join("document.bin"))?;
        let (_, plain) = self.sealer().open(id, &bytes)?;
        serde_json::from_slice(&plain).map_err(|_| Error::Damaged)
    }
    pub fn books_import(
        &self,
        entry: Entry,
        document: &Document,
        original: &[u8],
    ) -> Result<Entry, Error> {
        self.books_import_batch(&[(&entry, document, original)], &|| false)?
            .into_iter()
            .next()
            .ok_or(Error::Damaged)
    }

    /// Publish the index only after every new asset is sealed. Failed batches
    /// remove only directories created by this operation, never existing books.
    pub fn books_import_batch(
        &self,
        books: &[(&Entry, &Document, &[u8])],
        cancelled: &impl Fn() -> bool,
    ) -> Result<Vec<Entry>, Error> {
        if self.read_only() {
            return Err(Error::ReadOnly);
        }
        let mut index = self.books_index()?;
        let stage = self
            .books_path()
            .join(format!(".import-{}", random_hex_id()?));
        let mut moved = Vec::new();
        let mut pending = Vec::new();
        let commit = (|| {
            let mut result = Vec::new();
            for (entry, document, original) in books {
                if cancelled() {
                    return Err(Error::Cancelled);
                }
                if let Some(found) = index.entries.iter().find(|e| {
                    e.sha256 == entry.sha256
                        && e.source_id == entry.source_id
                        && e.remote_id == entry.remote_id
                }) {
                    result.push(found.clone());
                    continue;
                }
                if !super::valid_id(&entry.id) || self.books_path().join(&entry.id).exists() {
                    return Err(Error::Damaged);
                }
                let mut entry = (*entry).clone();
                let dir = stage.join(&entry.id);
                fs::create_dir_all(&dir)?;
                if let Some(cover) = entry.cover.take() {
                    self.write_atomic(
                        &dir.join("cover.bin"),
                        &self.sealer().seal(
                            FileKind::Blob,
                            &format!("{}:cover", entry.id),
                            cover.as_bytes(),
                        )?,
                    )?;
                    entry.cover = Some(entry.id.clone());
                }
                let bytes = serde_json::to_vec(document).map_err(|_| Error::Seal)?;
                self.write_atomic(
                    &dir.join("document.bin"),
                    &self.sealer().seal(FileKind::Snapshot, &entry.id, &bytes)?,
                )?;
                if cancelled() {
                    return Err(Error::Cancelled);
                }
                self.write_atomic(
                    &dir.join("original.bin"),
                    &self.sealer().seal(
                        FileKind::Blob,
                        &format!("{}:original", entry.id),
                        original,
                    )?,
                )?;
                pending.push(entry.id.clone());
                index.entries.push(entry.clone());
                result.push(entry);
            }
            for id in &pending {
                if cancelled() {
                    return Err(Error::Cancelled);
                }
                let destination = self.books_path().join(id);
                fs::rename(stage.join(id), &destination)?;
                moved.push(destination);
            }
            if cancelled() {
                return Err(Error::Cancelled);
            }
            if !pending.is_empty() {
                self.books_save_index(&index)?;
            }
            Ok(result)
        })();
        if commit.is_err() {
            for dir in moved {
                let _ = fs::remove_dir_all(dir);
            }
        }
        if stage.exists() {
            let _ = fs::remove_dir_all(stage);
        }
        commit
    }
    pub fn books_remove(&self, id: &str) -> Result<(), Error> {
        if !super::valid_id(id) {
            return Err(Error::NotFound);
        }
        let mut index = self.books_index()?;
        index.entries.retain(|e| e.id != id);
        self.books_save_index(&index)?;
        let dir = self.books_path().join(id);
        if dir.exists() {
            fs::remove_dir_all(dir)?;
        }
        Ok(())
    }
    pub fn books_original(&self, id: &str) -> Result<Vec<u8>, Error> {
        self.books_asset(id, false)
    }

    /// Rendering a PDF is reading access. It does not grant export permission.
    pub fn books_pdf(&self, id: &str) -> Result<Vec<u8>, Error> {
        self.books_asset(id, true)
    }

    fn books_asset(&self, id: &str, pdf_read: bool) -> Result<Vec<u8>, Error> {
        let index = self.books_index()?;
        let entry = index
            .entries
            .iter()
            .find(|e| e.id == id)
            .ok_or(Error::NotFound)?;
        if pdf_read {
            if entry.format != "pdf" || !entry.permissions().read {
                return Err(Error::Protected);
            }
        } else {
            entry.require_export()?;
        }
        let bytes = fs::read(self.books_path().join(id).join("original.bin"))?;
        let (_, plain) = self.sealer().open(&format!("{id}:original"), &bytes)?;
        use sha2::{Digest, Sha256};
        let hash = Sha256::digest(&plain)
            .iter()
            .map(|b| format!("{b:02x}"))
            .collect::<String>();
        if index
            .entries
            .iter()
            .find(|e| e.id == id)
            .is_none_or(|e| e.sha256 != hash)
        {
            return Err(Error::Damaged);
        }
        Ok(plain)
    }
}
#[cfg(target_os = "android")]
impl Notebook {
    pub fn books_credential(&self, id: &str, token: Option<&str>) -> Result<Option<String>, Error> {
        if !super::valid_id(id) && id != "notables" {
            return Err(Error::NotFound);
        }
        let path = self.books_path().join(format!("credential-{id}.bin"));
        let context = format!("books-credential:{id}");
        if let Some(token) = token {
            if self.read_only() {
                return Err(Error::ReadOnly);
            }
            if token.is_empty() {
                if path.exists() {
                    fs::remove_file(path)?;
                }
            } else {
                self.write_atomic(
                    &path,
                    &self
                        .sealer()
                        .seal(FileKind::Snapshot, &context, token.as_bytes())?,
                )?;
            }
            return Ok(None);
        }
        match fs::read(path) {
            Ok(bytes) => {
                let (_, plain) = self.sealer().open(&context, &bytes)?;
                String::from_utf8(plain)
                    .map(Some)
                    .map_err(|_| Error::Damaged)
            }
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(None),
            Err(e) => Err(e.into()),
        }
    }
}

impl Notebook {
    pub fn books_cover(&self, id: &str) -> Result<Option<String>, Error> {
        let index = self.books_index()?;
        let entry = index
            .entries
            .iter()
            .find(|e| e.id == id)
            .ok_or(Error::NotFound)?;
        if entry.cover.is_none() {
            return Ok(None);
        }
        let bytes = fs::read(self.books_path().join(id).join("cover.bin"))?;
        let (_, plain) = self.sealer().open(&format!("{id}:cover"), &bytes)?;
        String::from_utf8(plain)
            .map(Some)
            .map_err(|_| Error::Damaged)
    }
}
