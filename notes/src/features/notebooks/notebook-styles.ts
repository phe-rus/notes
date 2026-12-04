import { cn } from "@passui/react/cn";

/** Pixels of indent per level and the row's own padding. */
export const INDENT = 14;
export const ROW_PADDING = 8;

export const press = cn(
	"duration-(--duration-instant) ease-standard motion-reduce:transition-none",
);

/** The small square icon button used for row and header actions. */
export const small = cn(
	"grid size-6 shrink-0 place-items-center rounded-md outline-none max-md:size-9",
	"text-label-secondary hover:bg-accent/15 hover:text-accent-text",
	"focus-visible:ring-2 focus-visible:ring-accent/70 transition-colors",
	press,
);

/** A full width row in the tree or the recent list. */
export const row = cn(
	"flex h-6.5 w-full items-center gap-2 rounded-lg text-start text-footnote max-md:h-11 max-md:text-body",
	"text-label-secondary outline-none transition-colors",
	"hover:bg-accent/8 hover:text-label active:bg-accent/15",
	"focus-visible:ring-2 focus-visible:ring-accent/70",
	press,
);

/** Added to a row when its note is the open one. */
export const current = cn(
	"bg-accent/15 font-medium text-accent-text hover:bg-accent/15",
);

export const heading = cn("text-footnote font-semibold text-label ps-2");
