use crate::core::notebook::Notebook;
use crate::error::Error;
fn account(store: &Notebook, id: &str) -> String {
    format!("book-source:{}:{id}", store.id())
}
#[cfg(not(any(target_os = "android", target_os = "ios")))]
pub fn load(store: &Notebook, id: &str) -> Result<Option<String>, Error> {
    let entry = keyring::Entry::new("org.pherus.notables", &account(store, id))
        .map_err(|_| Error::KeychainUnavailable)?;
    match entry.get_secret() {
        Ok(mut bytes) => {
            let value = String::from_utf8(bytes.clone()).map_err(|_| Error::Damaged)?;
            use zeroize::Zeroize;
            bytes.zeroize();
            Ok(Some(value))
        }
        Err(keyring::Error::NoEntry) => Ok(None),
        Err(_) => Err(Error::KeychainUnavailable),
    }
}
#[cfg(not(any(target_os = "android", target_os = "ios")))]
pub fn save(store: &Notebook, id: &str, token: &str) -> Result<(), Error> {
    let entry = keyring::Entry::new("org.pherus.notables", &account(store, id))
        .map_err(|_| Error::KeychainUnavailable)?;
    if token.is_empty() {
        match entry.delete_credential() {
            Ok(()) | Err(keyring::Error::NoEntry) => Ok(()),
            Err(_) => Err(Error::KeychainUnavailable),
        }
    } else {
        entry
            .set_secret(token.as_bytes())
            .map_err(|_| Error::KeychainUnavailable)
    }
}
#[cfg(target_os = "ios")]
pub fn load(store: &Notebook, id: &str) -> Result<Option<String>, Error> {
    use security_framework::passwords::{generic_password, PasswordOptions};
    match generic_password(PasswordOptions::new_generic_password(
        "org.pherus.notables",
        &account(store, id),
    )) {
        Ok(bytes) => String::from_utf8(bytes)
            .map(Some)
            .map_err(|_| Error::Damaged),
        Err(error) if error.code() == security_framework_sys::base::errSecItemNotFound => Ok(None),
        Err(_) => Err(Error::KeychainUnavailable),
    }
}
#[cfg(target_os = "ios")]
pub fn save(store: &Notebook, id: &str, token: &str) -> Result<(), Error> {
    use security_framework::passwords::{delete_generic_password, set_generic_password};
    let account = account(store, id);
    if token.is_empty() {
        match delete_generic_password("org.pherus.notables", &account) {
            Ok(()) => Ok(()),
            Err(error) if error.code() == security_framework_sys::base::errSecItemNotFound => {
                Ok(())
            }
            Err(_) => Err(Error::KeychainUnavailable),
        }
    } else {
        set_generic_password("org.pherus.notables", &account, token.as_bytes())
            .map_err(|_| Error::KeychainUnavailable)
    }
}
// Android tokens use the existing notebook sealer and its app-private master-key storage.
#[cfg(target_os = "android")]
pub fn load(store: &Notebook, id: &str) -> Result<Option<String>, Error> {
    store.books_credential(id, None)
}
#[cfg(target_os = "android")]
pub fn save(store: &Notebook, id: &str, token: &str) -> Result<(), Error> {
    store.books_credential(id, Some(token)).map(|_| ())
}
