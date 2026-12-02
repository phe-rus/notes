use std::sync::Mutex;

use crate::core::artifacts::Artifacts;

#[derive(Default)]
pub struct AppState {
    pub artifacts: Mutex<Artifacts>,
}
