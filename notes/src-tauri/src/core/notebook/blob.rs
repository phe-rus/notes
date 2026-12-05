//! Attachment bytes (spec 0002): one sealed file per attachment at
//! `blobs/<aa>/<id>.bin`, under a random id, never a hash of the content, so two
//! identical photos do not show each other. A note's body holds only the id.

use std::fs;

use crate::core::crypto::random_hex_id;
use crate::core::notebook::{valid_id, FileKind, Notebook, Sealer};
use crate::error::Error;

/// The biggest attachment the store takes. Feature 11 owns the real limits.
pub const MAX_BLOB: usize = 64 * 1024 * 1024;

impl Notebook {
    fn blob_path(&self, id: &str) -> std::path::PathBuf {
        self.store_dir()
            .join("blobs")
            .join(&id[..2])
            .join(format!("{id}.bin"))
    }

    /// Seals `bytes` under a new random id and returns the id.
    pub fn save_blob(&self, bytes: &[u8]) -> Result<String, Error> {
        if bytes.len() > MAX_BLOB {
            return Err(Error::TooLarge);
        }
        let id = random_hex_id()?;
        let file = self.sealer().seal(FileKind::Blob, &id, bytes)?;
        self.write_atomic(&self.blob_path(&id), &file)?;

        Ok(id)
    }

    /// The bytes behind an id. A file that does not open is `Damaged`.
    pub fn load_blob(&self, id: &str) -> Result<Vec<u8>, Error> {
        if !valid_id(id) {
            return Err(Error::NotFound);
        }
        let file = fs::read(self.blob_path(id)).map_err(|error| match error.kind() {
            std::io::ErrorKind::NotFound => Error::NotFound,
            _ => Error::from(error),
        })?;
        match self.sealer().open(id, &file)? {
            (FileKind::Blob, bytes) => Ok(bytes),
            _ => Err(Error::Damaged),
        }
    }
}
