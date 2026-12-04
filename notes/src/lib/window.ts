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
