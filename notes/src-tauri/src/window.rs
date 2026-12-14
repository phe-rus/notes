use tauri::{LogicalSize, Manager, WebviewWindow};

const DEFAULT_WIDTH: f64 = 1200.0;
const DEFAULT_HEIGHT: f64 = 800.0;
const MIN_WIDTH: f64 = 960.0;
const MIN_HEIGHT: f64 = 640.0;

/// Narrow windows are an explicit development preview, never a saved desktop default.
#[cfg(desktop)]
pub fn mobile_preview() -> bool {
    cfg!(debug_assertions) && std::env::var("NOTABLES_MOBILE_PREVIEW").as_deref() == Ok("1")
}

/// Restore desktop-sized windows; repair old phone-sized preview geometry.
#[cfg(desktop)]
pub fn fit_first_window(app: &tauri::App) {
    #[cfg(target_os = "linux")]
    if let Some(window) = app.get_webview_window("main") {
        remove_decoration_shadow(&window);
    }

    let saved = app
        .path()
        .app_config_dir()
        .map(|dir| dir.join(".window-state.json").exists())
        .unwrap_or(false);
    if let Some(window) = app.get_webview_window("main") {
        if mobile_preview() {
            let _ = window.set_min_size(Some(LogicalSize::new(360.0, 480.0)));
            let _ = window.set_size(LogicalSize::new(360.0, 780.0));
            let _ = window.center();
        } else {
            fit_to_screen(&window, saved);
        }
    }
}

#[cfg(target_os = "linux")]
fn remove_decoration_shadow(window: &WebviewWindow) {
    use gtk::prelude::*;

    let Ok(window) = window.gtk_window() else {
        return;
    };
    let provider = gtk::CssProvider::new();
    // The rounded web frame owns the shadow; GTK's rectangular decoration must not add one.
    if provider
        .load_from_data(b"decoration { box-shadow: none; border: none; }")
        .is_ok()
    {
        window
            .style_context()
            .add_provider(&provider, gtk::STYLE_PROVIDER_PRIORITY_APPLICATION);
    }
}

#[cfg(desktop)]
fn fit_to_screen(window: &WebviewWindow, saved: bool) {
    let (available_width, available_height) = window
        .current_monitor()
        .ok()
        .flatten()
        .map(|monitor| {
            (
                f64::from(monitor.size().width) / monitor.scale_factor() * 0.95,
                f64::from(monitor.size().height) / monitor.scale_factor() * 0.9,
            )
        })
        .unwrap_or((DEFAULT_WIDTH, DEFAULT_HEIGHT));
    let minimum_width = MIN_WIDTH.min(available_width);
    let minimum_height = MIN_HEIGHT.min(available_height);
    let restore = saved
        && window.inner_size().ok().is_some_and(|size| {
            let scale = window.scale_factor().unwrap_or(1.0);
            f64::from(size.width) / scale >= minimum_width
                && f64::from(size.height) / scale >= minimum_height
        });
    let _ = window.set_min_size(Some(LogicalSize::new(minimum_width, minimum_height)));
    if restore {
        return;
    }
    let width = DEFAULT_WIDTH.min(available_width);
    let height = DEFAULT_HEIGHT.min(available_height);
    let _ = window.set_size(LogicalSize::new(width.round(), height.round()));
    let _ = window.center();
}
