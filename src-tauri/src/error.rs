use serde::ser::SerializeStruct;
use serde::{Serialize, Serializer};

#[derive(Debug, thiserror::Error)]
pub enum Error {
    #[error("the artifact name is empty")]
    EmptyName,
    #[error("the artifact was not found")]
    NotFound,
    #[error("this artifact cannot be changed")]
    Protected,
    #[error("only a folder can hold other artifacts")]
    NotAFolder,
}

impl Error {
    fn code(&self) -> &'static str {
        match self {
            Error::EmptyName => "empty_name",
            Error::NotFound => "not_found",
            Error::Protected => "protected",
            Error::NotAFolder => "not_a_folder",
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
