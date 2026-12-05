//! How the notebook seals and opens files. The store only ever sees this trait,
//! so where the key lives (keychain, passcode file) is not its business.

use crate::core::crypto::MasterKey;
use crate::core::notebook::envelope::{FileKind, Header};
use crate::error::Error;

pub trait Sealer {
    /// A whole file: the header, then the body sealed to this notebook and document.
    fn seal(&self, kind: FileKind, doc_id: &str, plaintext: &[u8]) -> Result<Vec<u8>, Error>;
    /// The kind and plaintext of a whole file, or `Damaged`.
    fn open(&self, doc_id: &str, file: &[u8]) -> Result<(FileKind, Vec<u8>), Error>;
}

/// The real sealer: AES-256-GCM under keys derived from the master key.
pub struct KeySealer {
    key: MasterKey,
    notebook_id: String,
    key_id: u16,
}

impl KeySealer {
    pub fn new(key: MasterKey, notebook_id: String, key_id: u16) -> Self {
        Self {
            key,
            notebook_id,
            key_id,
        }
    }

    pub fn key(&self) -> &MasterKey {
        &self.key
    }

    pub fn notebook_id(&self) -> &str {
        &self.notebook_id
    }

    /// The header bytes, then the notebook id and the document id, each with a
    /// two byte big endian length: what the seal authenticates besides the body.
    fn aad(&self, header: &[u8], doc_id: &str) -> Vec<u8> {
        let mut aad = header.to_vec();
        for part in [self.notebook_id.as_str(), doc_id] {
            aad.extend_from_slice(&(part.len() as u16).to_be_bytes());
            aad.extend_from_slice(part.as_bytes());
        }

        aad
    }
}

impl Sealer for KeySealer {
    fn seal(&self, kind: FileKind, doc_id: &str, plaintext: &[u8]) -> Result<Vec<u8>, Error> {
        let header = Header {
            kind,
            key_id: self.key_id,
        }
        .to_bytes();
        let body = self
            .key
            .seal(&self.notebook_id, &self.aad(&header, doc_id), plaintext)?;
        let mut file = header.to_vec();
        file.extend_from_slice(&body);

        Ok(file)
    }

    fn open(&self, doc_id: &str, file: &[u8]) -> Result<(FileKind, Vec<u8>), Error> {
        let (header, head, body) = Header::split(file)?;
        if header.key_id != self.key_id {
            return Err(Error::UnknownKeyId);
        }
        let plain = self
            .key
            .open(&self.notebook_id, &self.aad(head, doc_id), body)?;

        Ok((header.kind, plain))
    }
}
