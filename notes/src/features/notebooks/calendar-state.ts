import { createAtom, useSelector } from "@tanstack/react-store";

/** How far in the calendar is zoomed: every year, one year's twelve months, or months in a row. */
export type CalendarView = "years" | "year" | "month";

export type CalendarState = {
	view: CalendarView;
	/** The month the scroll has reached, as year * 12 + month. */
	visible: number | null;
	/** The chosen day, at local midnight; null until the page opens. */
	selected: number | null;
	/** Which way the last zoom went, and where from, so the new view grows out of what was tapped. */
	zoom: { dir: "in" | "out"; origin: string } | null;
};

/** The header shows the title and holds the buttons, the page holds the views, so they share this. */
export const calendarAtom = createAtom<CalendarState>({
	view: "month",
	visible: null,
	selected: null,
	zoom: null,
});
export const useCalendar = () => useSelector(calendarAtom);
export const setCalendar = (patch: Partial<CalendarState>) =>
	calendarAtom.set({ ...calendarAtom.get(), ...patch });

/** What the page registers so the header's buttons can move it. */
export const calendarControls: {
	today: () => void;
	step: (by: number) => void;
	zoomOut: () => void;
} = {
	today: () => undefined,
	step: () => undefined,
	zoomOut: () => undefined,
};

export const monthStartOf = (index: number) =>
	new Date(Math.floor(index / 12), index % 12, 1).getTime();

/** "December 2026", "2026" or "Years": the header's title for the zoom level. */
export const calendarTitle = (view: CalendarView, visible: number) =>
	view === "years"
		? "Years"
		: view === "year"
			? String(Math.floor(visible / 12))
			: new Date(monthStartOf(visible)).toLocaleDateString("en-US", {
					month: "long",
					year: "numeric",
				});
