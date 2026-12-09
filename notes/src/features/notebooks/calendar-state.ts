import { createAtom, useSelector } from "@tanstack/react-store";

/** How far in the calendar is zoomed: every year, one year's twelve months, or months in a row. */
export type CalendarView = "years" | "year" | "month" | "week" | "day";

export type CalendarState = {
	view: CalendarView;
	/** The month the scroll has reached, as year * 12 + month. */
	visible: number | null;
	/** The chosen day, at local midnight; null until the page opens. */
	selected: number | null;
	/** Whether the floating day panel is showing; the header's button toggles it. */
	panel: boolean;
	/** Which way the last zoom went, and where from, so the new view grows out of what was tapped. */
	zoom: { dir: "in" | "out"; origin: string } | null;
};

/** The header shows the title and holds the buttons, the page holds the views, so they share this. */
export const calendarAtom = createAtom<CalendarState>({
	view: "month",
	visible: null,
	selected: null,
	panel: false,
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
	setView: (view: CalendarView) => void;
} = {
	setView: () => undefined,
	today: () => undefined,
	step: () => undefined,
	zoomOut: () => undefined,
};

export const monthStartOf = (index: number) =>
	new Date(Math.floor(index / 12), index % 12, 1).getTime();

/** "December 2026", "2026", "Years", "7 – 13 December 2026" or "Wednesday 9 December": the header's title for the zoom level. */
export const calendarTitle = (
	view: CalendarView,
	visible: number,
	selected: number | null = null,
) => {
	if (view === "years") return "Years";
	if (view === "year") return String(Math.floor(visible / 12));
	if (selected !== null && view === "day") {
		return new Date(selected).toLocaleDateString("en-US", {
			weekday: "long",
			day: "numeric",
			month: "long",
		});
	}
	if (selected !== null && view === "week") {
		const first = new Date(selected);
		const start = new Date(
			first.getFullYear(),
			first.getMonth(),
			first.getDate() - ((first.getDay() - weekStartOf() + 7) % 7),
		);
		const end = new Date(
			start.getFullYear(),
			start.getMonth(),
			start.getDate() + 6,
		);
		const same = start.getMonth() === end.getMonth();

		return `${start.getDate()}${same ? "" : " " + start.toLocaleDateString("en-US", { month: "short" })} – ${end.getDate()} ${end.toLocaleDateString("en-US", { month: same ? "long" : "short" })} ${end.getFullYear()}`;
	}

	return new Date(monthStartOf(visible)).toLocaleDateString("en-US", {
		month: "long",
		year: "numeric",
	});
};

/** The first weekday of the person's region (0 is Sunday). */
export function weekStartOf() {
	try {
		const locale = new Intl.Locale(
			Intl.getCanonicalLocales(navigator.language)[0] ?? "en-US",
		) as Intl.Locale & {
			weekInfo?: { firstDay: number };
			getWeekInfo?: () => { firstDay: number };
		};
		const info = locale.getWeekInfo?.() ?? locale.weekInfo;
		if (info) return info.firstDay % 7;
	} catch {
		// An engine without week info: Sunday.
	}

	return 0;
}
