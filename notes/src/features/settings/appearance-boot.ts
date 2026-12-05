import { useLayoutEffect } from "react";

/** Where PassUI's AccentPicker remembers the accent. */
export const ACCENT_KEY = "passui-accent";
/** Where the interface text size is remembered on this device. */
export const TEXT_SIZE_KEY = "notables-text-size";

export const TEXT_SIZES = [
	{ value: "small", label: "Small", scale: 0.92 },
	{ value: "medium", label: "Default", scale: 1 },
	{ value: "large", label: "Large", scale: 1.12 },
] as const;

export type TextSize = (typeof TEXT_SIZES)[number]["value"];

export function readTextSize(): TextSize {
	const saved = localStorage.getItem(TEXT_SIZE_KEY);

	return TEXT_SIZES.find((size) => size.value === saved)?.value ?? "medium";
}

/** PassUI scales every text style from `--type-scale`, so one number moves the whole interface. */
export function applyTextSize(size: TextSize) {
	const scale = TEXT_SIZES.find((entry) => entry.value === size)?.scale ?? 1;
	document.documentElement.style.setProperty("--type-scale", String(scale));
	localStorage.setItem(TEXT_SIZE_KEY, size);
}

/**
 * Puts the saved accent and text size on the page before it first paints, so a
 * launch never shows the default colours and then switches. The pickers only
 * restore them once Appearance is open, which is too late.
 */
export function useAppearanceBoot() {
	useLayoutEffect(() => {
		const accent = localStorage.getItem(ACCENT_KEY);
		if (accent && accent !== "blush")
			document.documentElement.setAttribute("data-accent", accent);
		applyTextSize(readTextSize());
	}, []);
}
