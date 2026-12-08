//! The per-notebook Private setting shares the reserved encrypted settings id.
use std::fs;

use super::{FileKind, Notebook, Sealer};
use crate::error::Error;

const SETTINGS_ID: &str = "00000000000000000000000000000000";

impl Notebook {
    pub fn private(&self) -> Result<bool, Error> {
        let path = self.doc_dir(SETTINGS_ID).join("private.bin");
        let bytes = match fs::read(path) {
            Ok(bytes) => bytes,
            Err(error) if error.kind() == std::io::ErrorKind::NotFound => return Ok(false),
            Err(error) => return Err(error.into()),
        };
        let (kind, plain) = self.sealer().open(SETTINGS_ID, &bytes)?;
        if kind != FileKind::Snapshot {
            return Err(Error::Damaged);
        }
        serde_json::from_slice(&plain).map_err(|_| Error::Damaged)
    }

    pub fn set_private(&self, private: bool) -> Result<(), Error> {
        let plain = serde_json::to_vec(&private).map_err(|_| Error::Seal)?;
        let sealed = self
            .sealer()
            .seal(FileKind::Snapshot, SETTINGS_ID, &plain)?;
        self.write_atomic(&self.doc_dir(SETTINGS_ID).join("private.bin"), &sealed)
    }
}
