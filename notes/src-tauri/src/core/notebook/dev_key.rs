//! Debug builds only, until the keychain of spec 0003 is built: the master key
//! sits in a plain file beside the notebook (`keyStore: dev_file`). It is never
//! created over an existing notebook, so a lost key file reads as a wrong key,
//! not as a fresh start.

use std::fs;
use std::path::Path;

use crate::core::crypto::{hex, MasterKey};
use crate::core::notebook::{create_notebook, open_notebook, Notebook};
use crate::error::Error;

pub fn open_dev_notebook(dir: &Path) -> Result<Notebook, Error> {
    let root = dir.join("notebook");
    let key_file = dir.join("dev-key.hex");
    fs::create_dir_all(&root)?;
    if root.join(".notes").join("notebook.json").exists() {
        return open_notebook(&root, read_key(&key_file)?);
    }
    // A new notebook: the key goes to disk first, `notebook.json` last.
    let key = MasterKey::generate()?;
    fs::write(&key_file, hex(key.as_bytes()))?;

    create_notebook(&root, key)
}

fn read_key(path: &Path) -> Result<MasterKey, Error> {
    let text = fs::read_to_string(path).map_err(|_| Error::WrongKey)?;
    let text = text.trim();
    if text.len() != 64 {
        return Err(Error::WrongKey);
    }
    let mut bytes = [0u8; 32];
    for (index, byte) in bytes.iter_mut().enumerate() {
        *byte =
            u8::from_str_radix(&text[index * 2..index * 2 + 2], 16).map_err(|_| Error::WrongKey)?;
    }

    Ok(MasterKey::from_bytes(bytes))
}
