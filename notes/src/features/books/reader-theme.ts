/** Paper, white and night, taken from the reader boards. */
export const THEMES = {
	paper: {
		desk: "#F3EFE6",
		page: "#FFFDF8",
		gutter: "#F3EEDF",
		spine: "#E3DCCB",
		ink: "#24221F",
		head: "#8A8372",
	},
	white: {
		desk: "#EDEDED",
		page: "#FFFFFF",
		gutter: "#F0F0F0",
		spine: "#DADADA",
		ink: "#171717",
		head: "#8A8A8A",
	},
	night: {
		desk: "#0E0E0E",
		page: "#1B1A18",
		gutter: "#12110F",
		spine: "#000000",
		ink: "#D9D3C7",
		head: "#7C766A",
	},
} as const;
export type Theme = (typeof THEMES)[keyof typeof THEMES];
