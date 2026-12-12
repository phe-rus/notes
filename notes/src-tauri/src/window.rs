use tauri::{LogicalSize, Manager, WebviewWindow};

/// The share of the screen's width the first window takes.
const SCREEN_SHARE: f64 = 0.7;
/// The window is a 16:9 frame, like a video, so it never opens wide and short.
const ASPECT: f64 = 16.0 / 9.0;

/// On the very first run there is no saved window, so open one that suits this
/// screen: 16:9, about 70% of the screen's width, never taller than 80% of it,
/// and centered. After that the window-state plugin remembers size and place.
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
    if saved {
        return;
    }
    if let Some(window) = app.get_webview_window("main") {
        fit_to_screen(&window);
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
fn fit_to_screen(window: &WebviewWindow) {
    let Ok(Some(monitor)) = window.current_monitor() else {
        return;
    };
    let scale = monitor.scale_factor();
    let screen_width = f64::from(monitor.size().width) / scale;
    let screen_height = f64::from(monitor.size().height) / scale;

    let mut width = screen_width * SCREEN_SHARE;
    let mut height = width / ASPECT;
    if height > screen_height * 0.8 {
        height = screen_height * 0.8;
        width = height * ASPECT;
    }

    let _ = window.set_size(LogicalSize::new(width.round(), height.round()));
    let _ = window.center();
}
