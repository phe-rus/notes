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
/// Documents folder, in a folder named `notables` (Android keeps it in app storage).
/// iOS Documents is exposed in Files. Debug builds can set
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
    #[cfg(not(target_os = "android"))]
    let base = paths
        .document_dir()
        .or_else(|_| paths.home_dir().map(|home| home.join("Documents")));
    #[cfg(target_os = "android")]
    let base = paths.app_data_dir();

    let config_dir = paths.app_config_dir().ok()?;
    #[allow(unused_mut)]
    let mut default_root = base.ok()?.join("notables");
    #[cfg(not(target_os = "android"))]
    if let Ok(legacy) = paths.app_data_dir() {
        if let Err(error) =
            core::startup::move_legacy_default(&config_dir, &legacy.join("notables"), &default_root)
        {
            eprintln!("notebook remains in its previous folder: {error}");
            // In particular a relative default must keep resolving to the old
            // iOS notebook if a move cannot complete. Never create a replacement.
            #[cfg(target_os = "ios")]
            {
                default_root = legacy.join("notables");
            }
        }
    }

    Some(state::Places {
        config_dir,
        default_root,
    })
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    hardening::lock_down();
    let builder = tauri::Builder::default();
    #[cfg(desktop)]
    let builder = if window::mobile_preview() {
        builder
    } else {
        builder.plugin(tauri_plugin_window_state::Builder::default().build())
    };
    builder
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_notification::init())
        .manage(state::AppState::default())
        .setup(|app| {
            #[cfg(desktop)]
            window::fit_first_window(app);
            let state = app.state::<state::AppState>();
            *state::held(&state.places) = places(app);
            let status = commands::crypto::try_open(&state);
            if let core::startup::Status::Locked { reason } = status {
                eprintln!("notebook is locked: {reason:?}");
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            greet,
            commands::books::books_library,
            commands::books::books_pdf,
            commands::books::books_cover,
            commands::books::books_catalogue_cover,
            commands::books::books_social,
            commands::books::books_source_credential,
            commands::books::books_search_text,
            commands::books::books_chapter,
            commands::books::books_permissions,
            commands::books::books_remove,
            commands::books::books_collection,
            commands::books::books_source_save,
            commands::books::books_source_remove,
            commands::books::books_search,
            commands::books::books_source_item,
            commands::books::books_acquire,
            commands::books::books_import,
            commands::books::books_cancel_import,
            commands::books::books_export,
            commands::crypto::crypto_status,
            commands::lock::lock_state,
            commands::lock::set_lock,
            commands::lock::check_lock,
            commands::lock::clear_lock,
            commands::export::choose_pdf_path,
            commands::export::choose_export_path,
            commands::export::export_book,
            commands::export::export_pdf,
            commands::export::print_note,
            commands::crypto::retry_keychain,
            commands::crypto::restore_with_phrase,
            commands::crypto::reveal_recovery_words,
            commands::crypto::has_recovery_words,
            commands::privacy::notebook_private,
            commands::privacy::set_notebook_private,
            commands::privacy::set_artifact_sensitive,
            commands::artifact::list_artifacts,
            commands::artifact::create_artifact,
            commands::artifact::rename_artifact,
            commands::artifact::delete_artifact,
            commands::artifact::move_artifact,
            commands::artifact::update_artifact_body,
            commands::artifact::get_artifact_body,
            commands::artifact::list_trashed_artifacts,
            commands::artifact::restore_artifact,
            commands::artifact::erase_artifact,
            commands::artifact::empty_trash,
            commands::artifact::save_blob,
            commands::artifact::pick_images,
            commands::artifact::load_blob,
            commands::artifact::fetch_link_preview,
            commands::artifact::keep_image,
            commands::artifact::fetch_image,
            commands::artifact::pick_file,
            commands::artifact::save_file_as,
            commands::artifact::sync_from_files,
            commands::artifact::tidy_top_level,
            commands::history::list_versions,
            commands::history::read_version,
            commands::history::keep_version,
            commands::history::set_version_kept,
            commands::history::restore_version,
            commands::history::history_cursor,
            commands::history::branch_version,
            commands::history::history_policy,
            commands::history::set_history_policy,
            commands::history::history_usage,
            commands::history::storage_usage,
            commands::history::clean_history,
            commands::notebook::search_notes,
            commands::notebook::note_connections,
            commands::notebook::note_graph,
            commands::notebook::configure_database,
            commands::notebook::create_matter,
            commands::notebook::set_cover,
            commands::notebook::set_property,
            commands::notebook::set_word_goal,
            commands::notebook::set_look,
            commands::notebook::set_comments,
            commands::notebook::set_smart_folder,
            commands::notebook::start_mind_map,
            commands::notebook::set_invoice_paid,
            commands::notebook::set_paper_style,
            commands::notebook::seal_document,
            commands::notebook::check_seal,
            commands::notebook::duplicate_artifact,
            commands::notebook::book_set,
            commands::notebook::chapter_set,
            commands::notebook::reading_state_get,
            commands::notebook::reading_state_put,
            commands::notebook::set_pinned,
            commands::notebook::set_template,
            commands::notebook::create_from_template,
            commands::notebook::builtin_templates
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
