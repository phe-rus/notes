//! Reading state: one sealed record per book (spec 0009). The app owns its shape;
//! this only keeps the bytes, sealed like every other file in the notebook.
use std::fs;

use super::{FileKind, Notebook, Sealer};
use crate::error::Error;

const SETTINGS_ID: &str = "00000000000000000000000000000000";

impl Notebook {
    pub fn reading_state(&self, book_id: &str) -> Result<Option<serde_json::Value>, Error> {
        if !super::valid_id(book_id) {
            return Err(Error::NotFound);
        }
        let path = self
            .doc_dir(SETTINGS_ID)
            .join(format!("reading-{book_id}.bin"));
        let bytes = match fs::read(path) {
            Ok(bytes) => bytes,
            Err(error) if error.kind() == std::io::ErrorKind::NotFound => return Ok(None),
            Err(error) => return Err(error.into()),
        };
        let (kind, plain) = self.sealer().open(SETTINGS_ID, &bytes)?;
        if kind != FileKind::Snapshot {
            return Err(Error::Damaged);
        }
        serde_json::from_slice(&plain)
            .map(Some)
            .map_err(|_| Error::Damaged)
    }

    pub fn set_reading_state(&self, book_id: &str, state: &serde_json::Value) -> Result<(), Error> {
        if !super::valid_id(book_id) {
            return Err(Error::NotFound);
        }
        let plain = serde_json::to_vec(state).map_err(|_| Error::Seal)?;
        if plain.len() > 2_000_000 {
            return Err(Error::Io(
                "Reading notes for this book are too large.".into(),
            ));
        }
        let sealed = self
            .sealer()
            .seal(FileKind::Snapshot, SETTINGS_ID, &plain)?;
        self.write_atomic(
            &self
                .doc_dir(SETTINGS_ID)
                .join(format!("reading-{book_id}.bin")),
            &sealed,
        )
    }
}
