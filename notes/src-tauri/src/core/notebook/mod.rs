//! A notebook on disk (spec 0002): a folder holding a hidden `.notes/` store,
//! like `.git/`. Every file in it is sealed except `notebook.json`. This module
//! never imports `tauri`, so the same code runs on every platform and in tools.

mod blob;
mod envelope;
pub mod history;
mod note;
mod privacy;
mod reading;
mod sealer;
mod slots;

use std::fs;
use std::io::Write;
use std::path::{Path, PathBuf};

use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use base64::Engine;
use serde::{Deserialize, Serialize};

use crate::core::crypto::{random_hex_id, MasterKey};
use crate::error::Error;

#[allow(unused_imports)]
pub use envelope::FileKind;
pub(crate) use note::valid_id;
pub use sealer::KeySealer;
#[allow(unused_imports)]
pub use sealer::Sealer;
pub use slots::read_recovery_slot;

/// The newest `formatVersion` this app can write. A higher one opens read only.
pub const FORMAT_VERSION: u32 = 1;
const STORE: &str = ".notes";
const HEADER_FILE: &str = "notebook.json";
const ALG: &str = "A256GCM+HKDF-SHA256";

#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct KeyEntry {
    key_id: u16,
    alg: String,
    /// Base64url of `HMAC(verify key, notebookId, keyId)`.
    verifier: String,
}

/// `notebook.json`: the one plain file. It says nothing about any note.
#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Header {
    format_version: u32,
    notebook_id: String,
    active_key_id: u16,
    keys: Vec<KeyEntry>,
    header_revision: u32,
    /// Recovery slots (spec 0003); empty until the user asks for recovery words.
    #[serde(default)]
    slots: Vec<serde_json::Value>,
}

pub struct Notebook {
    root: PathBuf,
    id: String,
    read_only: bool,
    sealer: KeySealer,
}

impl Notebook {
    /// The notebook folder: `.notes/` sits inside it.
    pub fn root(&self) -> &std::path::Path {
        &self.root
    }

    pub fn id(&self) -> &str {
        &self.id
    }

    /// True when the notebook was written by a newer app: it opens, nothing writes.
    pub fn read_only(&self) -> bool {
        self.read_only
    }

    pub fn sealer(&self) -> &KeySealer {
        &self.sealer
    }

    pub(crate) fn store_dir(&self) -> PathBuf {
        self.store()
    }

    fn store(&self) -> PathBuf {
        self.root.join(STORE)
    }

    /// `docs/`: the folder of all document directories.
    pub fn docs_dir(&self) -> PathBuf {
        self.store().join("docs")
    }

    /// `docs/<aa>/<id>/`: one directory per note, per folder and for the settings.
    pub fn doc_dir(&self, id: &str) -> PathBuf {
        self.store().join("docs").join(&id[..2]).join(id)
    }

    /// Writes a file so that a crash leaves the old file or the new one, never half:
    /// into `tmp/` first, flushed to disk, then renamed into place.
    pub fn write_atomic(&self, path: &Path, bytes: &[u8]) -> Result<(), Error> {
        if self.read_only {
            return Err(Error::ReadOnly);
        }
        write_atomic_in(&self.store().join("tmp"), path, bytes)
    }
}

fn write_atomic_in(tmp: &Path, path: &Path, bytes: &[u8]) -> Result<(), Error> {
    fs::create_dir_all(tmp)?;
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)?;
    }
    let temp = tmp.join(format!("{}.tmp", random_hex_id()?));
    let result = (|| {
        let mut file = fs::File::create(&temp)?;
        file.write_all(bytes)?;
        file.sync_all()?;
        fs::rename(&temp, path)?;
        Ok(())
    })();
    if result.is_err() {
        let _ = fs::remove_file(&temp);
    }
    result
}

/// Makes a new notebook in `root` with the given master key.
#[allow(dead_code)]
pub fn create_notebook(root: &Path, key: MasterKey) -> Result<Notebook, Error> {
    create_notebook_with_id(root, key, random_hex_id()?)
}

/// The same, under an id chosen first, so the key can be put in the keychain
/// under that id before `notebook.json` exists (spec 0003: key first, header last).
pub fn create_notebook_with_id(
    root: &Path,
    key: MasterKey,
    notebook_id: String,
) -> Result<Notebook, Error> {
    let store = root.join(STORE);
    if store.exists() {
        return Err(Error::NotEmpty);
    }
    let key_id = 1;
    let header = Header {
        format_version: FORMAT_VERSION,
        notebook_id: notebook_id.clone(),
        active_key_id: key_id,
        keys: vec![KeyEntry {
            key_id,
            alg: ALG.into(),
            verifier: URL_SAFE_NO_PAD.encode(key.verifier(&notebook_id, key_id)),
        }],
        header_revision: 1,
        slots: Vec::new(),
    };
    for dir in ["docs", "blobs", "tmp"] {
        fs::create_dir_all(store.join(dir))?;
    }
    let json = serde_json::to_vec_pretty(&header).map_err(|error| Error::Io(error.to_string()))?;
    write_atomic_in(&store.join("tmp"), &store.join(HEADER_FILE), &json)?;

    Ok(Notebook {
        root: root.to_path_buf(),
        id: notebook_id.clone(),
        read_only: false,
        sealer: KeySealer::new(key, notebook_id, key_id),
    })
}

/// True when `root` holds a notebook header.
pub fn has_notebook(root: &Path) -> bool {
    root.join(STORE).join(HEADER_FILE).exists()
}

/// The id in `root`'s plain `notebook.json`: how the keychain item is found.
pub fn notebook_id_at(root: &Path) -> Result<String, Error> {
    let bytes = fs::read(root.join(STORE).join(HEADER_FILE))?;
    let header: Header = serde_json::from_slice(&bytes).map_err(|_| Error::NotANotebook)?;

    Ok(header.notebook_id)
}

/// Opens the notebook in `root`. A key that does not match is `WrongKey`, which
/// is not the same as a notebook full of damaged notes.
pub fn open_notebook(root: &Path, key: MasterKey) -> Result<Notebook, Error> {
    let bytes =
        fs::read(root.join(STORE).join(HEADER_FILE)).map_err(|error| match error.kind() {
            std::io::ErrorKind::NotFound => Error::NotANotebook,
            _ => Error::from(error),
        })?;
    let header: Header = serde_json::from_slice(&bytes).map_err(|_| Error::NotANotebook)?;
    let entry = header
        .keys
        .iter()
        .find(|entry| entry.key_id == header.active_key_id)
        .ok_or(Error::NotANotebook)?;
    let expected = key.verifier(&header.notebook_id, entry.key_id);
    if URL_SAFE_NO_PAD.decode(&entry.verifier).ok().as_deref() != Some(expected.as_slice()) {
        return Err(Error::WrongKey);
    }

    Ok(Notebook {
        root: root.to_path_buf(),
        id: header.notebook_id.clone(),
        read_only: header.format_version > FORMAT_VERSION,
        sealer: KeySealer::new(key, header.notebook_id, header.active_key_id),
    })
}

mod books;
