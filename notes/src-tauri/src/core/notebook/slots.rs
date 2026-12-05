//! The recovery slot in `notebook.json` (spec 0003, AC-11): the one time the
//! header is rewritten, whole and atomically, with a higher `headerRevision`.

use std::fs;
use std::path::Path;

use super::{Header, Notebook, HEADER_FILE, STORE};
use crate::core::crypto::recovery::Slot;
use crate::error::Error;

fn read_header(root: &Path) -> Result<Header, Error> {
    let bytes = fs::read(root.join(STORE).join(HEADER_FILE))?;

    serde_json::from_slice(&bytes).map_err(|_| Error::NotANotebook)
}

/// The recovery slot of the notebook in `root`, read from its plain header, so it
/// can be had before the notebook is open (that is when recovery is needed).
pub fn read_recovery_slot(root: &Path) -> Result<Option<Slot>, Error> {
    let header = read_header(root)?;

    Ok(header
        .slots
        .into_iter()
        .filter_map(|slot| serde_json::from_value::<Slot>(slot).ok())
        .find(|slot| slot.kind == "recovery"))
}

impl Notebook {
    pub fn has_recovery_slot(&self) -> bool {
        matches!(read_recovery_slot(&self.root), Ok(Some(_)))
    }

    /// Puts `slot` in the header in place of any earlier one: new words make the
    /// old words stop working. Other slot kinds are left as they are.
    pub fn set_recovery_slot(&self, slot: &Slot) -> Result<(), Error> {
        if self.read_only() {
            return Err(Error::ReadOnly);
        }
        let mut header = read_header(&self.root)?;
        header.slots.retain(|existing| {
            existing.get("type").and_then(|kind| kind.as_str()) != Some("recovery")
        });
        header
            .slots
            .push(serde_json::to_value(slot).map_err(|error| Error::Io(error.to_string()))?);
        header.header_revision += 1;
        let json =
            serde_json::to_vec_pretty(&header).map_err(|error| Error::Io(error.to_string()))?;

        self.write_atomic(&self.root.join(STORE).join(HEADER_FILE), &json)
    }
}
