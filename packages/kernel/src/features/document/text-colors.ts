/** The colours a selection can take, named after Notion's, following light and dark through CSS variables. */
export const NOTE_COLORS = [
	"gray",
	"brown",
	"orange",
	"yellow",
	"green",
	"blue",
	"purple",
	"pink",
	"red",
] as const;

export type NoteColor = (typeof NOTE_COLORS)[number];

export const textColorValue = (color: NoteColor) => `var(--note-text-${color})`;
export const backgroundColorValue = (color: NoteColor) =>
	`var(--note-bg-${color})`;

export const COLOR_LABELS: Record<NoteColor, string> = {
	gray: "Gray",
	brown: "Brown",
	orange: "Orange",
	yellow: "Yellow",
	green: "Green",
	blue: "Blue",
	purple: "Purple",
	pink: "Pink",
	red: "Red",
};
