//! "Save as PDF": the open note, printed by the webview itself into a file, so what the page's
//! print stylesheet shows (the note alone, at its real length) is what the PDF holds.

use crate::error::Error;

/// Asks where to put the PDF; `None` when the person cancels.
#[tauri::command]
pub async fn choose_pdf_path(app: tauri::AppHandle, name: String) -> Result<Option<String>, Error> {
    use tauri::Manager;
    use tauri_plugin_dialog::DialogExt;

    tauri::async_runtime::spawn_blocking(move || {
        let file_name: String = name
            .chars()
            .map(|c| if "/\\:*?\"<>|".contains(c) { '-' } else { c })
            .collect();
        let mut dialog = app
            .dialog()
            .file()
            .set_title("Save as PDF")
            .set_file_name(format!("{}.pdf", file_name.trim()))
            .add_filter("PDF", &["pdf"]);
        #[cfg(not(any(target_os = "android", target_os = "ios")))]
        if let Some(window) = app.get_webview_window("main") {
            dialog = dialog.set_parent(&window);
        }
        match dialog.blocking_save_file() {
            Some(chosen) => {
                let mut path = chosen
                    .into_path()
                    .map_err(|error| Error::Io(error.to_string()))?;
                if path.extension().is_none() {
                    path.set_extension("pdf");
                }

                Ok(Some(path.to_string_lossy().into_owned()))
            }
            None => Ok(None),
        }
    })
    .await
    .map_err(|error| Error::Io(error.to_string()))?
}

/// Prints the window's page to `path` as a PDF, without a print dialog.
#[tauri::command]
pub async fn export_pdf(window: tauri::WebviewWindow, path: String) -> Result<(), Error> {
    #[cfg(target_os = "linux")]
    {
        use std::sync::mpsc;
        use webkit2gtk::PrintOperationExt;

        let (done, finished) = mpsc::channel::<Result<(), String>>();
        let target = std::path::Path::new(&path);
        let uri = format!("file://{}", target.to_string_lossy());
        window
            .with_webview(move |webview| {
                let view = webview.inner();
                let operation = webkit2gtk::PrintOperation::new(&view);
                let settings = gtk::PrintSettings::new();
                settings.set(gtk::PRINT_SETTINGS_OUTPUT_URI, Some(&uri));
                settings.set(gtk::PRINT_SETTINGS_OUTPUT_FILE_FORMAT, Some("pdf"));
                settings.set(gtk::PRINT_SETTINGS_PRINTER, Some("Print to File"));
                operation.set_print_settings(&settings);
                let setup = gtk::PageSetup::new();
                setup.set_paper_size(&gtk::PaperSize::new(Some("iso_a4")));
                operation.set_page_setup(&setup);
                let ok = done.clone();
                operation.connect_finished(move |_| {
                    let _ = ok.send(Ok(()));
                });
                let failed = done.clone();
                operation.connect_failed(move |_, error| {
                    let _ = failed.send(Err(error.to_string()));
                });
                operation.print();
            })
            .map_err(|error| Error::Io(error.to_string()))?;

        return tauri::async_runtime::spawn_blocking(move || {
            finished
                .recv_timeout(std::time::Duration::from_secs(60))
                .map_err(|_| Error::Io("printing took too long".into()))?
                .map_err(Error::Io)
        })
        .await
        .map_err(|error| Error::Io(error.to_string()))?;
    }

    #[cfg(not(target_os = "linux"))]
    {
        let _ = (window, path);

        Err(Error::Io(
            "saving a PDF is not built for this platform yet".into(),
        ))
    }
}

/// Opens the system print dialog for the window's page: pick a printer (a receipt printer, say)
/// or "Print to File". The page's print stylesheet keeps only the note.
#[tauri::command]
pub async fn print_note(window: tauri::WebviewWindow) -> Result<(), Error> {
    #[cfg(target_os = "linux")]
    {
        use webkit2gtk::PrintOperationExt;

        window
            .with_webview(move |webview| {
                let view = webview.inner();
                let operation = webkit2gtk::PrintOperation::new(&view);
                let setup = gtk::PageSetup::new();
                setup.set_paper_size(&gtk::PaperSize::new(Some("iso_a4")));
                operation.set_page_setup(&setup);
                operation.run_dialog(None::<&gtk::Window>);
            })
            .map_err(|error| Error::Io(error.to_string()))?;

        return Ok(());
    }

    #[cfg(not(target_os = "linux"))]
    {
        let _ = window;

        Err(Error::Io("printing is not built for this platform yet".into()))
    }
}

/// Asks where to save a book export; `None` when the person cancels.
#[tauri::command]
pub async fn choose_export_path(
    app: tauri::AppHandle,
    name: String,
    extension: String,
    label: String,
) -> Result<Option<String>, Error> {
    use tauri::Manager;
    use tauri_plugin_dialog::DialogExt;

    if !["md", "txt", "epub", "docx"].contains(&extension.as_str()) {
        return Err(Error::Io("That file type is not offered.".into()));
    }
    tauri::async_runtime::spawn_blocking(move || {
        let file_name: String = name
            .chars()
            .map(|c| if "/\\:*?\"<>|".contains(c) { '-' } else { c })
            .collect();
        let mut dialog = app
            .dialog()
            .file()
            .set_title("Export book")
            .set_file_name(format!("{}.{extension}", file_name.trim()))
            .add_filter(label, &[extension.as_str()]);
        #[cfg(not(any(target_os = "android", target_os = "ios")))]
        if let Some(window) = app.get_webview_window("main") {
            dialog = dialog.set_parent(&window);
        }
        match dialog.blocking_save_file() {
            Some(chosen) => {
                let mut path = chosen
                    .into_path()
                    .map_err(|error| Error::Io(error.to_string()))?;
                if path.extension().is_none() {
                    path.set_extension(&extension);
                }
                Ok(Some(path.to_string_lossy().into_owned()))
            }
            None => Ok(None),
        }
    })
    .await
    .map_err(|error| Error::Io(error.to_string()))?
}

/// Writes the chosen notes of a book to `path` as one file, in one step: the file appears whole or
/// not at all, and success means it exists on disk.
#[tauri::command]
pub fn export_book(
    state: tauri::State<crate::state::AppState>,
    book_id: String,
    ids: Vec<String>,
    format: String,
    path: String,
) -> Result<(), Error> {
    use crate::core::export::{build, Format};

    let format = Format::parse(&format).ok_or_else(|| Error::Io("That file type is not offered.".into()))?;
    let (book, pieces, cover) = {
        let items = super::artifact::unlocked(&state)?;
        let (book, pieces) = items.export_pieces(&book_id, &ids)?;
        // A missing or unreadable cover only leaves the cover out; it never stops the export.
        let cover = book.cover_blob_id.as_ref().and_then(|blob| items.load_blob(blob).ok());
        (book, pieces, cover)
    };
    let bytes = build(format, &book, &pieces, &book_id, cover.as_deref());
    let target = std::path::PathBuf::from(&path);
    let mut staging = target.clone().into_os_string();
    staging.push(".part");
    let staging = std::path::PathBuf::from(staging);
    std::fs::write(&staging, bytes).map_err(|error| Error::Io(error.to_string()))?;
    std::fs::rename(&staging, &target).map_err(|error| {
        let _ = std::fs::remove_file(&staging);
        Error::Io(error.to_string())
    })
}
