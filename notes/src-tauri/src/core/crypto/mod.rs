//! The primitives of spec 0003: one master key, labelled derived keys, a fresh
//! file key for every sealed file, and HMAC names. Only AES-256-GCM,
//! HKDF-SHA-256 and HMAC-SHA-256 are used, so WebCrypto can open the same files.

use aes_gcm::aead::{Aead, KeyInit, Payload};
use aes_gcm::{Aes256Gcm, Nonce};
use hkdf::Hkdf;
use hmac::{Hmac, Mac};
use sha2::Sha256;
use zeroize::{Zeroize, ZeroizeOnDrop};

use crate::error::Error;

pub mod keystore;
pub mod recovery;

pub const SALT_LEN: usize = 16;
pub const NONCE_LEN: usize = 12;
pub const TAG_LEN: usize = 16;

/// A 32 byte secret that is zeroed when it goes out of scope.
#[derive(Zeroize, ZeroizeOnDrop)]
pub struct Secret([u8; 32]);

impl Secret {
    pub fn from_bytes(bytes: [u8; 32]) -> Self {
        Self(bytes)
    }

    pub fn as_bytes(&self) -> &[u8; 32] {
        &self.0
    }
}

/// Fills a buffer from the operating system's random source.
pub fn random<const N: usize>() -> Result<[u8; N], Error> {
    let mut bytes = [0u8; N];
    getrandom::fill(&mut bytes).map_err(|_| Error::Random)?;

    Ok(bytes)
}

/// 32 lowercase hex characters: the shape of every id.
pub fn random_hex_id() -> Result<String, Error> {
    Ok(hex(&random::<16>()?))
}

pub fn hex(bytes: &[u8]) -> String {
    bytes.iter().map(|byte| format!("{byte:02x}")).collect()
}

/// The labels of spec 0003 for keys derived from the master key.
#[derive(Clone, Copy)]
pub enum Label {
    Name,
    Index,
    Meta,
    Verify,
}

impl Label {
    fn text(self) -> &'static str {
        match self {
            Label::Name => "ntbl/v1/name",
            Label::Index => "ntbl/v1/index",
            Label::Meta => "ntbl/v1/meta",
            Label::Verify => "ntbl/v1/verify",
        }
    }
}

/// The key every other key comes from. It is random, never typed, and only ever
/// lives in memory, in the OS keychain, or wrapped by the recovery words.
#[derive(ZeroizeOnDrop)]
pub struct MasterKey(Secret);

impl MasterKey {
    pub fn generate() -> Result<Self, Error> {
        Ok(Self(Secret(random::<32>()?)))
    }

    pub fn from_bytes(bytes: [u8; 32]) -> Self {
        Self(Secret(bytes))
    }

    pub fn as_bytes(&self) -> &[u8; 32] {
        self.0.as_bytes()
    }

    /// `HKDF-SHA-256(ikm = MK, salt = none, info = label 0x00 notebookId)`.
    pub fn derive(&self, label: Label, notebook_id: &str) -> Secret {
        expand(self, None, label.text(), notebook_id)
    }

    /// A fresh key for one file, from the file's own random salt.
    fn file_key(&self, salt: &[u8; SALT_LEN], notebook_id: &str) -> Secret {
        expand(self, Some(salt), "ntbl/v1/file", notebook_id)
    }

    /// The keyed hash that names a snapshot: 32 hex characters of the plaintext state.
    pub fn name_hash(&self, notebook_id: &str, state: &[u8]) -> String {
        let key = self.derive(Label::Name, notebook_id);
        let mut mac =
            <Hmac<Sha256> as KeyInit>::new_from_slice(key.as_bytes()).expect("any key length");
        mac.update(state);

        hex(&mac.finalize().into_bytes()[..16])
    }

    /// Tells a wrong key from damaged files: `HMAC(verify key, notebookId, keyId)`.
    pub fn verifier(&self, notebook_id: &str, key_id: u16) -> Vec<u8> {
        let key = self.derive(Label::Verify, notebook_id);
        let mut mac =
            <Hmac<Sha256> as KeyInit>::new_from_slice(key.as_bytes()).expect("any key length");
        mac.update(notebook_id.as_bytes());
        mac.update(&key_id.to_be_bytes());

        mac.finalize().into_bytes().to_vec()
    }

    /// Seals a body as `salt, nonce, ciphertext + tag` under a fresh file key.
    pub fn seal(&self, notebook_id: &str, aad: &[u8], plaintext: &[u8]) -> Result<Vec<u8>, Error> {
        let salt = random::<SALT_LEN>()?;
        let nonce = random::<NONCE_LEN>()?;
        let key = self.file_key(&salt, notebook_id);
        let cipher = Aes256Gcm::new_from_slice(key.as_bytes()).expect("32 byte key");
        let sealed = cipher
            .encrypt(
                &Nonce::from(nonce),
                Payload {
                    msg: plaintext,
                    aad,
                },
            )
            .map_err(|_| Error::Seal)?;
        let mut out = Vec::with_capacity(SALT_LEN + NONCE_LEN + sealed.len());
        out.extend_from_slice(&salt);
        out.extend_from_slice(&nonce);
        out.extend_from_slice(&sealed);

        Ok(out)
    }

    /// Opens a body written by `seal`. A wrong key, a changed byte and a
    /// truncated file all fail the same way, as damaged.
    pub fn open(&self, notebook_id: &str, aad: &[u8], body: &[u8]) -> Result<Vec<u8>, Error> {
        if body.len() < SALT_LEN + NONCE_LEN + TAG_LEN {
            return Err(Error::Damaged);
        }
        let (salt, rest) = body.split_at(SALT_LEN);
        let (nonce, sealed) = rest.split_at(NONCE_LEN);
        let key = self.file_key(salt.try_into().expect("16 bytes"), notebook_id);
        let cipher = Aes256Gcm::new_from_slice(key.as_bytes()).expect("32 byte key");

        cipher
            .decrypt(
                &Nonce::try_from(nonce).map_err(|_| Error::Damaged)?,
                Payload { msg: sealed, aad },
            )
            .map_err(|_| Error::Damaged)
    }
}

fn expand(key: &MasterKey, salt: Option<&[u8]>, label: &str, notebook_id: &str) -> Secret {
    let mut info = Vec::with_capacity(label.len() + 1 + notebook_id.len());
    info.extend_from_slice(label.as_bytes());
    info.push(0);
    info.extend_from_slice(notebook_id.as_bytes());
    let mut out = [0u8; 32];
    Hkdf::<Sha256>::new(salt, key.as_bytes())
        .expand(&info, &mut out)
        .expect("32 bytes is a valid length");

    Secret(out)
}
