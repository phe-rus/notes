import type { PointerEvent as ReactPointerEvent } from "react";
import { type Dated, upcomingOf } from "@/features/notebooks/dates";
import type { DropAt } from "@/features/notebooks/event-drag";
import { type Artifact, useArtifacts } from "@/features/notebooks/notebook";

const DAY = 86_400_000;
const MAX_PILLS = 3;
/** One shared empty list, so a quiet day gets the same props every time and is not redrawn. */
const NONE: never[] = [];
/** Months drawn before and after the current one. */
const BEFORE = 12;
const AFTER = 24;

type Event = Dated & { color: string };

const startOfDay = (when: number) => {
	const d = new Date(when);

	return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};
const addDays = (when: number, n: number) => {
	const d = new Date(when);

	return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n).getTime();
};
const keyOf = (when: number) => {
	const d = new Date(when);

	return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};
/** A month counted from year 0, so months add as plain numbers. */
const monthIndexOf = (when: number) => {
	const d = new Date(when);

	return d.getFullYear() * 12 + d.getMonth();
};
const monthStart = (index: number) =>
	new Date(Math.floor(index / 12), index % 12, 1).getTime();
const clock = (time: string) => {
	const [h, m] = time.split(":").map(Number);

	return new Date(2000, 0, 1, h, m).toLocaleTimeString("en-US", {
		hour: "numeric",
		minute: "2-digit",
	});
};

/** The first weekday of the person's region (0 is Sunday); the old app followed it too. */
function firstWeekday() {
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

/** "Today", "Tomorrow", "Fri 13 Dec", or how long ago it was. */
export function whenLabel(day: number, now: number) {
	const diff = Math.round((day - startOfDay(now)) / DAY);
	if (diff === 0) return "Today";
	if (diff === 1) return "Tomorrow";
	if (diff === -1) return "Yesterday";
	if (diff < 0) return `${-diff} days ago`;

	return new Date(day).toLocaleDateString("en-US", {
		weekday: "short",
		day: "numeric",
		month: "short",
	});
}

/** The count the sidebar shows: what is late or due today. */
export function useDueCount() {
	const { artifacts } = useArtifacts();
	const { overdue, today } = upcomingOf(artifacts, Date.now());

	return overdue.length + today.length;
}

/** The same top folder always gets the same colour, like one calendar in Apple Calendar. */
function colorOf(byId: Map<string, Artifact>, note: Artifact) {
	let item = note;
	while (item.parentId && byId.has(item.parentId)) {
		item = byId.get(item.parentId) as Artifact;
	}
	let hash = 0;
	for (const ch of item.name) hash = (hash * 31 + ch.charCodeAt(0)) % 360;

	return `oklch(0.62 0.17 ${hash})`;
}

/** Six weeks of seven days for a month, starting on `weekStart`, trimmed to the weeks that hold the month. */
function weeksOf(index: number, weekStart: number) {
	const first = monthStart(index);
	const lead = (new Date(first).getDay() - weekStart + 7) % 7;
	const start = addDays(first, -lead);
	const month = index % 12;

	return Array.from({ length: 6 }, (_, row) =>
		Array.from({ length: 7 }, (_, col) => addDays(start, row * 7 + col)),
	).filter((week) => week.some((day) => new Date(day).getMonth() === month));
}

const remPx = () =>
	Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;

/** Grid sizes are in rem, so they follow the app's Text size setting like the type does. */
const HOUR = 3.5;
const GUTTER = 3.25;

type MoveStart = (down: ReactPointerEvent, event: Event) => void;

/** The day cell under the pointer, for a pill dragged across the month. */
function monthAt(x: number, y: number): DropAt | null {
	const cell = document
		.elementFromPoint(x, y)
		?.closest<HTMLElement>("[data-day]");
	if (!cell) return null;
	const day = Number(cell.dataset.day);

	return {
		day,
		el: cell,
		caption: new Date(day).toLocaleDateString("en-US", {
			weekday: "short",
			day: "numeric",
			month: "short",
		}),
	};
}

/** The day column and quarter hour under the pointer, for a block dragged across the grid. */
function gridAt(x: number, y: number): DropAt | null {
	const column = document
		.elementFromPoint(x, y)
		?.closest<HTMLElement>("[data-col]");
	if (!column) return null;
	const day = Number(column.dataset.col);
	const box = column.getBoundingClientRect();
	const minutes = Math.max(
		0,
		Math.min(1425, Math.floor(((y - box.top) / (HOUR * remPx())) * 4) * 15),
	);
	const time = `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

	return {
		day,
		time,
		caption: `${new Date(day).toLocaleDateString("en-US", { weekday: "short", day: "numeric", month: "short" })}, ${clock(time)}`,
	};
}

/** Days as columns of hours, as in Apple's Day and Week views: all-day things on top, timed ones placed by their hour. */

export type { Event, MoveStart };
export {
	AFTER,
	addDays,
	BEFORE,
	clock,
	colorOf,
	DAY,
	firstWeekday,
	GUTTER,
	gridAt,
	HOUR,
	keyOf,
	MAX_PILLS,
	monthAt,
	monthIndexOf,
	monthStart,
	NONE,
	remPx,
	startOfDay,
	weeksOf,
};
