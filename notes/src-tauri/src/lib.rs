use tauri::Manager;

mod commands;
mod core;
mod error;
mod hardening;
mod state;
mod window;

// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

/// Where this device keeps its config and makes its first notebook: the OS's own
/// Documents folder, in a folder named `notables` (the phone builds keep it in the
/// app's private storage until they are given a place). Debug builds can set
/// `NOTABLES_HOME` to work in a throwaway folder, config and notebook both.
fn places(app: &tauri::App) -> Option<state::Places> {
    use tauri::Manager;
    #[cfg(debug_assertions)]
    if let Ok(home) = std::env::var("NOTABLES_HOME") {
        let home = std::path::PathBuf::from(home);
        return Some(state::Places {
            config_dir: home.join("config"),
            default_root: home.join("notebook"),
        });
    }
    let paths = app.path();
    #[cfg(not(any(target_os = "android", target_os = "ios")))]
    let base = paths.document_dir().or_else(|_| paths.app_data_dir());
    #[cfg(any(target_os = "android", target_os = "ios"))]
    let base = paths.app_data_dir();

    Some(state::Places {
        config_dir: paths.app_config_dir().ok()?,
        default_root: base.ok()?.join("notables"),
    })
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    hardening::lock_down();
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_window_state::Builder::default().build())
        .manage(state::AppState::default())
        .setup(|app| {
            window::fit_first_window(app);
            let state = app.state::<state::AppState>();
            *state.places.lock().unwrap() = places(app);
            let status = commands::crypto::try_open(&state);
            if let core::startup::Status::Locked { reason } = status {
                eprintln!("notebook is locked: {reason:?}");
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            greet,
            commands::crypto::crypto_status,
            commands::crypto::retry_keychain,
            commands::crypto::restore_with_phrase,
            commands::crypto::reveal_recovery_words,
            commands::crypto::has_recovery_words,
            commands::artifact::list_artifacts,
            commands::artifact::create_artifact,
            commands::artifact::rename_artifact,
            commands::artifact::delete_artifact,
            commands::artifact::move_artifact,
            commands::artifact::update_artifact_body,
            commands::artifact::get_artifact_body,
            commands::artifact::list_trashed_artifacts,
            commands::artifact::restore_artifact,
            commands::artifact::save_blob,
            commands::artifact::load_blob,
            commands::artifact::sync_from_files
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
