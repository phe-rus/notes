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

#[cfg(target_os = "ios")]
mod ios {
    use security_framework::passwords::{generic_password, set_generic_password, PasswordOptions};
    use security_framework_sys::base::errSecItemNotFound;

    use super::*;

    const SERVICE: &str = "org.pherus.notables";

    impl KeyStore for OsKeyStore {
        fn load(&self, notebook_id: &str) -> Result<MasterKey, KeyStoreError> {
            let account = format!("notebook:{notebook_id}");
            let mut secret =
                match generic_password(PasswordOptions::new_generic_password(SERVICE, &account)) {
                    Ok(secret) => secret,
                    Err(error) if error.code() == errSecItemNotFound => {
                        return Err(KeyStoreError::Missing);
                    }
                    Err(_) => return Err(KeyStoreError::Unavailable),
                };
            let key = <[u8; 32]>::try_from(secret.as_slice()).map(MasterKey::from_bytes);
            secret.zeroize();
            key.map_err(|_| KeyStoreError::Missing)
        }

        fn store(&self, notebook_id: &str, key: &MasterKey) -> Result<(), KeyStoreError> {
            set_generic_password(SERVICE, &format!("notebook:{notebook_id}"), key.as_bytes())
                .map_err(|_| KeyStoreError::Unavailable)
        }
    }
}

#[cfg(target_os = "android")]
mod phone {
    use std::path::PathBuf;

    use super::*;

    /// The app's private folder. Android gives every app its own, closed to other apps and
    /// encrypted with the phone's lock. A hardware-backed Keystore wrap comes after this.
    fn key_file(notebook_id: &str) -> Result<PathBuf, KeyStoreError> {
        let cmdline =
            std::fs::read("/proc/self/cmdline").map_err(|_| KeyStoreError::Unavailable)?;
        let package = cmdline.split(|b| *b == 0).next().unwrap_or_default();
        let package = String::from_utf8_lossy(package).into_owned();
        if package.is_empty() || notebook_id.contains(['/', '.']) {
            return Err(KeyStoreError::Unavailable);
        }
        let dir = PathBuf::from("/data/data")
            .join(package)
            .join("files")
            .join("keys");
        std::fs::create_dir_all(&dir).map_err(|_| KeyStoreError::Unavailable)?;
        Ok(dir.join(notebook_id))
    }

    impl KeyStore for OsKeyStore {
        fn load(&self, notebook_id: &str) -> Result<MasterKey, KeyStoreError> {
            let mut secret = match std::fs::read(key_file(notebook_id)?) {
                Ok(secret) => secret,
                Err(e) if e.kind() == std::io::ErrorKind::NotFound => {
                    return Err(KeyStoreError::Missing)
                }
                Err(_) => return Err(KeyStoreError::Unavailable),
            };
            let key = <[u8; 32]>::try_from(secret.as_slice()).map(MasterKey::from_bytes);
            secret.zeroize();
            key.map_err(|_| KeyStoreError::Missing)
        }

        fn store(&self, notebook_id: &str, key: &MasterKey) -> Result<(), KeyStoreError> {
            std::fs::write(key_file(notebook_id)?, key.as_bytes())
                .map_err(|_| KeyStoreError::Unavailable)
        }
    }
}
