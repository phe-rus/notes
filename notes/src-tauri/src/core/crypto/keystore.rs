//! Where the master key lives (spec 0003): the operating system's keychain, so
//! the app opens with no passcode and no setup. The notebook folder never holds
//! the key; this trait is all the rest of the core knows about where it is.

use zeroize::Zeroize;

use crate::core::crypto::MasterKey;

#[derive(Debug, PartialEq, Eq)]
pub enum KeyStoreError {
    /// The keychain answered and holds no key for this notebook.
    Missing,
    /// The keychain could not be reached (locked, denied, not running).
    Unavailable,
}

pub trait KeyStore {
    fn load(&self, notebook_id: &str) -> Result<MasterKey, KeyStoreError>;
    fn store(&self, notebook_id: &str, key: &MasterKey) -> Result<(), KeyStoreError>;
}

/// The OS keychain: Keychain Services, Credential Manager, or the Secret Service.
pub struct OsKeyStore;

#[cfg(not(any(target_os = "android", target_os = "ios")))]
mod os {
    use super::*;

    const SERVICE: &str = "org.pherus.notables";

    fn entry(notebook_id: &str) -> Result<keyring::Entry, KeyStoreError> {
        keyring::Entry::new(SERVICE, &format!("notebook:{notebook_id}"))
            .map_err(|_| KeyStoreError::Unavailable)
    }

    impl KeyStore for OsKeyStore {
        fn load(&self, notebook_id: &str) -> Result<MasterKey, KeyStoreError> {
            let mut secret = match entry(notebook_id)?.get_secret() {
                Ok(secret) => secret,
                Err(keyring::Error::NoEntry) => return Err(KeyStoreError::Missing),
                Err(_) => return Err(KeyStoreError::Unavailable),
            };
            let key = <[u8; 32]>::try_from(secret.as_slice()).map(MasterKey::from_bytes);
            secret.zeroize();

            key.map_err(|_| KeyStoreError::Missing)
        }

        fn store(&self, notebook_id: &str, key: &MasterKey) -> Result<(), KeyStoreError> {
            entry(notebook_id)?
                .set_secret(key.as_bytes())
                .map_err(|_| KeyStoreError::Unavailable)
        }
    }
}

#[cfg(any(target_os = "android", target_os = "ios"))]
impl KeyStore for OsKeyStore {
    // The phone key stores come with the phone build; until then nothing is kept.
    fn load(&self, _: &str) -> Result<MasterKey, KeyStoreError> {
        Err(KeyStoreError::Unavailable)
    }

    fn store(&self, _: &str, _: &MasterKey) -> Result<(), KeyStoreError> {
        Err(KeyStoreError::Unavailable)
    }
}
