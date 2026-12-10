import { createAtom, useSelector } from "@tanstack/react-store";

/** Where kid mode is remembered on this device, so a restart stays in it. */
const KID_KEY = "notables-kid-mode";

/** The interface scale while kid mode is on; it replaces the saved Text size, which comes back after. */
export const KID_SCALE = 1.3;

/** Screens a child never lands on: the ones that explain themselves in grown-up words. */
const GROWN_UP_PATHS = [
	"/settings",
	"/graph",
	"/tags",
	"/tag/",
	"/templates",
	"/trash",
];

export const kidMode = createAtom<boolean>(
	typeof localStorage !== "undefined" && localStorage.getItem(KID_KEY) === "on",
);

export const useKidMode = () => useSelector(kidMode);

/** Only the state and the page mark: appearance-boot's `switchKidMode` also moves the text scale. */
export function storeKidMode(on: boolean) {
	kidMode.set(on);
	try {
		localStorage.setItem(KID_KEY, on ? "on" : "off");
	} catch {
		/* It lasts until the window closes when storage is unavailable. */
	}
	document.documentElement.toggleAttribute("data-kid", on);
}

/** Whether a child may open this page. */
export function kidMayOpen(pathname: string) {
	return !GROWN_UP_PATHS.some(
		(path) =>
			pathname === path ||
			pathname.startsWith(`${path}${path.endsWith("/") ? "" : "/"}`),
	);
}
