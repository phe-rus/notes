mod commands;
mod core;
mod error;
mod state;
mod window;

// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

/// Opens the notebook so note bodies are sealed to disk. Until the keychain
/// exists (spec 0003) only debug builds do; a release build keeps notes in memory.
/// A notebook that will not open leaves the app in memory too, and says why.
fn attach_notebook(app: &tauri::App) {
    #[cfg(debug_assertions)]
    {
        use tauri::Manager;
        let opened = app
            .path()
            .app_data_dir()
            .map_err(|error| error.to_string())
            .and_then(|dir| {
                core::notebook::open_dev_notebook(&dir).map_err(|error| error.to_string())
            });
        let opened = match opened {
            Ok(notebook) => app
                .state::<state::AppState>()
                .artifacts
                .lock()
                .unwrap()
                .attach(notebook)
                .map_err(|error| error.to_string()),
            Err(message) => Err(message),
        };
        if let Err(message) = opened {
            eprintln!("notebook not opened, notes stay in memory: {message}");
        }
    }
    #[cfg(not(debug_assertions))]
    let _ = app;
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_window_state::Builder::default().build())
        .manage(state::AppState::default())
        .setup(|app| {
            window::fit_first_window(app);
            attach_notebook(app);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            greet,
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
            commands::artifact::load_blob
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
