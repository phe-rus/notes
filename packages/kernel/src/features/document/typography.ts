import { type CSSProperties, useSyncExternalStore } from "react";

/** A face a note can be set in. `stack` is what goes into `font-family`. */
export type NoteFont = {
	id: string;
	label: string;
	/** The line shown on its specimen tile. */
	sample: string;
	stack: string;
	/** Roomier faces want a touch more leading. */
	leading?: number;
};

const SERIF_TAIL = `"New York", "Iowan Old Style", Georgia, serif`;

export const FONTS: NoteFont[] = [
	{
		id: "newsreader",
		label: "Newsreader",
		sample: "Ag",
		stack: `"Newsreader Variable", ${SERIF_TAIL}`,
	},
	{
		id: "lora",
		label: "Lora",
		sample: "Ag",
		stack: `"Lora Variable", ${SERIF_TAIL}`,
	},
	{
		id: "source-serif",
		label: "Source Serif",
		sample: "Ag",
		stack: `"Source Serif 4 Variable", ${SERIF_TAIL}`,
	},
	{
		id: "garamond",
		label: "Garamond",
		sample: "Ag",
		stack: `"EB Garamond Variable", Garamond, ${SERIF_TAIL}`,
		leading: 1.05,
	},
	{
		id: "fraunces",
		label: "Fraunces",
		sample: "Ag",
		stack: `"Fraunces Variable", ${SERIF_TAIL}`,
	},
	{
		id: "playfair",
		label: "Playfair",
		sample: "Ag",
		stack: `"Playfair Display Variable", ${SERIF_TAIL}`,
	},
	{
		id: "inter",
		label: "Inter",
		sample: "Ag",
		stack: `"Inter Variable", -apple-system, "Segoe UI", sans-serif`,
	},
	{
		id: "mono",
		label: "Mono",
		sample: "Ag",
		stack: `"JetBrains Mono Variable", ui-monospace, "SF Mono", Menlo, monospace`,
		leading: 0.95,
	},
	{
		id: "caveat",
		label: "Caveat",
		sample: "Ag",
		stack: `"Caveat Variable", "Bradley Hand", cursive`,
		leading: 0.95,
	},
	{
		id: "patrick-hand",
		label: "Patrick Hand",
		sample: "Ag",
		stack: `"Patrick Hand", "Bradley Hand", cursive`,
		leading: 1,
	},
];

/** How much air a note has: the gap between blocks and the height of a line. */
export type NoteSpacing = {
	id: "tight" | "normal" | "airy";
	label: string;
	/** Space between blocks, in rem. */
	gap: number;
	/** Line height as a multiple of the type size. */
	leading: number;
};

/** No face or spacing sets a line tighter than this multiple of the type size. */
const MIN_LEADING = 1.4;

export const SPACINGS: NoteSpacing[] = [
	{ id: "tight", label: "Tight", gap: 0.3, leading: 1.55 },
	{ id: "normal", label: "Comfortable", gap: 0.65, leading: 1.75 },
	{ id: "airy", label: "Airy", gap: 1.1, leading: 1.95 },
];

export type Typography = { font: string; spacing: NoteSpacing["id"] };

const KEY = "notables:typography";
const DEFAULT: Typography = { font: "newsreader", spacing: "normal" };
const listeners = new Set<() => void>();
let current: Typography = read();

function read(): Typography {
	try {
		const saved = JSON.parse(
			localStorage.getItem(KEY) ?? "null",
		) as Partial<Typography> | null;

		return {
			font: FONTS.some((f) => f.id === saved?.font)
				? (saved?.font as string)
				: DEFAULT.font,
			spacing: SPACINGS.some((s) => s.id === saved?.spacing)
				? (saved?.spacing as Typography["spacing"])
				: DEFAULT.spacing,
		};
	} catch {
		return DEFAULT;
	}
}

/** Per device for now; it moves into the notebook's settings document when that exists. */
export function setTypography(next: Partial<Typography>) {
	current = { ...current, ...next };
	try {
		localStorage.setItem(KEY, JSON.stringify(current));
	} catch {
		// Private browsing: the choice lasts until the window closes.
	}
	for (const listener of listeners) listener();
}

export function useTypography() {
	return useSyncExternalStore(
		(listener) => {
			listeners.add(listener);

			return () => listeners.delete(listener);
		},
		() => current,
	);
}

/** The custom properties the note page reads (read by the note theme, editor-theme.ts). */
export function typographyStyle({ font, spacing }: Typography): CSSProperties {
	const face = FONTS.find((f) => f.id === font) ?? FONTS[0];
	const air = SPACINGS.find((s) => s.id === spacing) ?? SPACINGS[1];

	return {
		"--note-serif": face.stack,
		"--note-gap": `${air.gap}rem`,
		"--note-leading": String(
			Math.max(MIN_LEADING, air.leading * (face.leading ?? 1)),
		),
	} as CSSProperties;
}
