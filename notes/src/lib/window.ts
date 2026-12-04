import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";

/**
 * Marks the page with `data-maximized` while the window fills the screen, so
 * styles can drop the rounded corners then. Desktop app only; called once at start.
 */
export async function watchMaximized() {
	if (!isTauri()) return;
	const win = getCurrentWindow();

	const sync = async () => {
		const full = (await win.isMaximized()) || (await win.isFullscreen());
		document.documentElement.toggleAttribute("data-maximized", full);
	};

	await sync();
	await win.onResized(sync);
}
