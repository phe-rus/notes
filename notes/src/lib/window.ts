import { getCurrentWebview } from "@tauri-apps/api/webview";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { isDesktopApp } from "@/lib/platform";

/**
 * Marks the page so styles can draw the window: `data-desktop` for the app's
 * own rounded frame, and `data-maximized` while it fills the screen, when the
 * corners go square. Called once at start; does nothing in a browser or on a phone.
 */
export async function watchWindow() {
	if (!isDesktopApp()) return;
	const root = document.documentElement;
	root.toggleAttribute("data-desktop", true);

	const win = getCurrentWindow();
	const sync = async () => {
		const full = (await win.isMaximized()) || (await win.isFullscreen());
		root.toggleAttribute("data-maximized", full);
	};

	await sync();
	await win.onResized(sync);
}

/**
 * The app is a window, not a web page: Ctrl+wheel, a trackpad pinch, Ctrl and + / - / 0,
 * and Safari-style gestures must not scale the whole page. Screens that want a pinch for
 * themselves (the calendar) listen for it; this only stops the page from zooming.
 * If the webview scaled anyway, it is put back to 100%.
 */
export function lockZoom() {
	const stop = (event: Event) => event.preventDefault();
	window.addEventListener(
		"wheel",
		(event) => {
			if (event.ctrlKey) event.preventDefault();
		},
		{ passive: false, capture: true },
	);
	for (const name of ["gesturestart", "gesturechange", "gestureend"]) {
		window.addEventListener(name, stop, { passive: false });
	}
	window.addEventListener("keydown", (event) => {
		if (
			(event.ctrlKey || event.metaKey) &&
			["+", "=", "-", "_", "0"].includes(event.key)
		) {
			event.preventDefault();
		}
	});

	if (!isDesktopApp()) return;
	const ratio = window.devicePixelRatio;
	const restore = () => {
		if (
			window.devicePixelRatio !== ratio ||
			(window.visualViewport?.scale ?? 1) !== 1
		) {
			void getCurrentWebview().setZoom(1);
		}
	};
	window.addEventListener("resize", restore);
	window.visualViewport?.addEventListener("resize", restore);
}
