use tauri::{LogicalSize, Manager, WebviewWindow};

/// The share of the screen's width the first window takes.
const SCREEN_SHARE: f64 = 0.7;
/// The window is a 16:9 frame, like a video, so it never opens wide and short.
const ASPECT: f64 = 16.0 / 9.0;

/// On the very first run there is no saved window, so open one that suits this
/// screen: 16:9, about 70% of the screen's width, never taller than 80% of it,
/// and centered. After that the window-state plugin remembers size and place.
pub fn fit_first_window(app: &tauri::App) {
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
