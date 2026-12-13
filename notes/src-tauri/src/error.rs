use serde::ser::SerializeStruct;
use serde::{Serialize, Serializer};

#[derive(Debug, thiserror::Error)]
pub enum Error {
    #[error("Import cancelled. No books were added.")]
    Cancelled,
    #[error("the artifact name is empty")]
    EmptyName,
    #[error("the artifact was not found")]
    NotFound,
    #[error("this artifact cannot be changed")]
    Protected,
    #[error("an artifact cannot be moved into itself")]
    Cycle,
    #[error("the system could not provide random bytes")]
    Random,
    #[error("a file could not be sealed")]
    Seal,
    #[error("this file is damaged or was not written with this key")]
    Damaged,
    #[error("this key does not open the notebook")]
    WrongKey,
    #[error("the file was sealed with a key this notebook does not list")]
    UnknownKeyId,
    #[error("this folder is not a notebook")]
    NotANotebook,
    #[error("this folder already holds a notebook or other files")]
    NotEmpty,
    #[error("this file is too big to keep")]
    TooLarge,
    #[error("these words do not open this notebook")]
    WrongPhrase,
    #[error("{}", invalid_phrase(*.0))]
    InvalidPhrase(Option<usize>),
    #[error("this notebook has no recovery words yet")]
    NoRecoverySlot,
    #[error("the keychain could not be reached")]
    KeychainUnavailable,
    #[error("the notebook is locked")]
    Locked,
    #[error("this note was deleted for good")]
    Tombstoned,
    #[error("this notebook is open for reading only")]
    ReadOnly,
    #[error("the disk said: {0}")]
    Io(String),
    /// A link preview that could not be made, in words meant for the person.
    #[error("{0}")]
    Preview(String),
}

/// Says which word is wrong when that is known, counting from 1.
fn invalid_phrase(position: Option<usize>) -> String {
    match position {
        Some(at) => format!("word {at} is not one of the recovery words"),
        None => "these are not valid recovery words".into(),
    }
}

impl From<std::io::Error> for Error {
    fn from(error: std::io::Error) -> Self {
        Error::Io(error.to_string())
    }
}

impl Error {
    fn code(&self) -> &'static str {
        match self {
            Error::Cancelled => "cancelled",
            Error::EmptyName => "empty_name",
            Error::NotFound => "not_found",
            Error::Protected => "protected",
            Error::Cycle => "cycle",
            Error::Random => "random",
            Error::Seal => "seal",
            Error::Damaged => "damaged",
            Error::WrongKey => "wrong_key",
            Error::UnknownKeyId => "unknown_key_id",
            Error::NotANotebook => "not_a_notebook",
            Error::NotEmpty => "not_empty",
            Error::ReadOnly => "read_only",
            Error::Tombstoned => "tombstoned",
            Error::Locked => "locked",
            Error::WrongPhrase => "wrong_phrase",
            Error::InvalidPhrase(_) => "invalid_phrase",
            Error::NoRecoverySlot => "no_recovery_slot",
            Error::KeychainUnavailable => "keychain_unavailable",
            Error::TooLarge => "too_large",
            Error::Io(_) => "io",
            Error::Preview(_) => "preview",
        }
    }
}

impl Serialize for Error {
    fn serialize<S: Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        let mut state = serializer.serialize_struct("Error", 2)?;
        state.serialize_field("code", self.code())?;
        state.serialize_field("message", &self.to_string())?;
        state.end()
    }
}
