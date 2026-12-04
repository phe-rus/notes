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

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_window_state::Builder::default().build())
        .manage(state::AppState::default())
        .setup(|app| {
            window::fit_first_window(app);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            greet,
            commands::artifact::list_artifacts,
            commands::artifact::create_artifact,
            commands::artifact::rename_artifact,
            commands::artifact::delete_artifact,
            commands::artifact::move_artifact,
            commands::artifact::update_artifact_body
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
