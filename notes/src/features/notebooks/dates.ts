import { gridOf, parseLine } from "@/features/notebooks/note-text";
import type { Artifact } from "@/features/notebooks/notebook";

/** One thing with a day on it, found in a note's text. */
export type Dated = {
	/** Stable for one line of one note. */
	key: string;
	noteId: string;
	noteName: string;
	label: string;
	/** Midnight of the day it falls on. */
	day: number;
	time: string | null;
	/** Set on each coming occurrence of a repeating line ("weekly"); its day is that occurrence's. */
	repeat?: string;
};

/** An unchecked to-do with no day on it. */
export type OpenTask = Pick<Dated, "key" | "noteId" | "noteName" | "label">;

export type Upcoming = {
	/** Open to-dos from every note that have no day, in note order. */
	open: OpenTask[];
	overdue: Dated[];
	today: Dated[];
	week: Dated[];
	later: Dated[];
};

const DAY = 86_400_000;
const MONTHS = [
	"jan",
	"feb",
	"mar",
	"apr",
	"may",
	"jun",
	"jul",
	"aug",
	"sep",
	"oct",
	"nov",
	"dec",
];
const WEEKDAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const MONTH = MONTHS.join("|");
const DAY_MONTH = new RegExp(
	`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(${MONTH})[a-z]*\\.?(?:,?\\s+(\\d{4}))?`,
	"i",
);
const MONTH_DAY = new RegExp(
	`\\b(${MONTH})[a-z]*\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?:,?\\s+(\\d{4}))?`,
	"i",
);
const ISO = /\b(\d{4})-(\d{2})-(\d{2})\b/;
const WEEKDAY =
	/\b(mon(?:day)?|tue(?:s|sday)?|wed(?:nesday)|thu(?:rs|rsday)?|fri(?:day)?|saturday|sunday)\b/i;
const RELATIVE = /\b(today|tomorrow)\b/i;
const EXPLICIT = new RegExp(
	`${DAY_MONTH.source}|${MONTH_DAY.source}|${ISO.source}`,
	"i",
);
const TIME = /\b([01]?\d|2[0-3]):([0-5]\d)\b/;
/** Cells and words that say a row is already dealt with. */
const SETTLED =
	/^(yes|done|paid|true|x|signed|delivered|sent|approved|complete[d]?)$/i;

type Repeat = { unit: "day" | "week" | "month" | "year"; every: number };
const UNITS = {
	day: "day",
	week: "week",
	month: "month",
	year: "year",
} as const;
/** How far ahead a repeating line is laid out: the calendar's two years and a little. */
const HORIZON = 760 * DAY;

/**
 * Whether a line repeats: "every week", "every 2 weeks", "every other month", "weekly",
 * "fortnightly", "every Monday". Without a number it is every one.
 */
export function repeatOf(line: string): Repeat | null {
	const text = line.toLowerCase();
	const counted =
		/\bevery\s+(\d+|other|second)\s+(day|week|month|year)s?\b/.exec(text);
	if (counted) {
		const every = /^\d+$/.test(counted[1]) ? Number(counted[1]) : 2;

		return every > 0
			? { unit: UNITS[counted[2] as keyof typeof UNITS], every }
			: null;
	}
	const plain = /\bevery\s+(day|week|month|year)\b/.exec(text);
	if (plain) return { unit: UNITS[plain[1] as keyof typeof UNITS], every: 1 };
	if (/\b(fortnightly|biweekly)\b/.test(text))
		return { unit: "week", every: 2 };
	const adverb = /\b(daily|weekly|monthly|yearly|annually)\b/.exec(text);
	if (adverb) {
		const unit: Repeat["unit"] =
			adverb[1] === "daily"
				? "day"
				: adverb[1] === "weekly"
					? "week"
					: adverb[1] === "monthly"
						? "month"
						: "year";

		return { unit, every: 1 };
	}
	if (
		new RegExp(`\\bevery\\s+${WEEKDAY.source.slice(2, -2)}\\b`, "i").test(line)
	)
		return { unit: "week", every: 1 };

	return null;
}

/** The days a repeat lands on from its first day, from today to the horizon. */
function occurrences(first: number, repeat: Repeat, today: number) {
	const days: number[] = [];
	const start = new Date(first);
	for (let n = 0; days.length < 800; n++) {
		const step = n * repeat.every;
		const day =
			repeat.unit === "day"
				? first + step * DAY
				: repeat.unit === "week"
					? first + step * 7 * DAY
					: monthsOn(start, repeat.unit === "month" ? step : step * 12);
		if (day > today + HORIZON) break;
		if (day >= today) days.push(day);
	}

	return days;
}

/** The same day of the month some months on; a short month keeps its last day (31 Jan, then 28 Feb). */
function monthsOn(from: Date, months: number) {
	const target = new Date(from.getFullYear(), from.getMonth() + months, 1);
	const last = new Date(
		target.getFullYear(),
		target.getMonth() + 1,
		0,
	).getDate();
	target.setDate(Math.min(from.getDate(), last));

	return target.getTime();
}

const midnight = (when: number) => {
	const date = new Date(when);

	return new Date(
		date.getFullYear(),
		date.getMonth(),
		date.getDate(),
	).getTime();
};

/** The day a date written in a line falls on; a day with no year is the next time it comes round. */
export function dayIn(line: string, now: number): number | null {
	const today = midnight(now);
	const year = new Date(now).getFullYear();
	const place = (y: number, month: number, d: number, written: boolean) => {
		let when = new Date(y, month, d).getTime();
		// Written without a year and long past: it means next year's.
		if (!written && when < today - 60 * DAY)
			when = new Date(y + 1, month, d).getTime();

		return when;
	};
	const iso = ISO.exec(line);
	if (iso)
		return new Date(
			Number(iso[1]),
			Number(iso[2]) - 1,
			Number(iso[3]),
		).getTime();
	const dm = DAY_MONTH.exec(line);
	if (dm) {
		return place(
			dm[3] ? Number(dm[3]) : year,
			MONTHS.indexOf(dm[2].slice(0, 3).toLowerCase()),
			Number(dm[1]),
			!!dm[3],
		);
	}
	const md = MONTH_DAY.exec(line);
	if (md) {
		return place(
			md[3] ? Number(md[3]) : year,
			MONTHS.indexOf(md[1].slice(0, 3).toLowerCase()),
			Number(md[2]),
			!!md[3],
		);
	}
	const relative = RELATIVE.exec(line);
	if (relative)
		return today + (relative[1].toLowerCase() === "tomorrow" ? DAY : 0);
	const weekday = WEEKDAY.exec(line);
	if (weekday) {
		const target = WEEKDAYS.indexOf(weekday[1].toLowerCase().slice(0, 3));
		const ahead = (target - new Date(now).getDay() + 7) % 7;

		return today + ahead * DAY;
	}

	return null;
}

/** Everything still to do in a note that has a day on it. Checked items and settled rows are left out. */
export function datedIn(note: Artifact, now: number): Dated[] {
	if (note.truncated || note.sensitive || note.kind === "folder") return [];
	const today = midnight(now);
	const found: Dated[] = [];
	const add = (label: string, day: number, line: string, index: number) => {
		const time = TIME.exec(line);
		const every = repeatOf(line);
		const one = {
			key: `${note.id}:${index}`,
			noteId: note.id,
			noteName: note.name,
			label: label.replace(/\s+/g, " ").trim(),
			day,
			time: time ? `${time[1].padStart(2, "0")}:${time[2]}` : null,
		};
		if (!every) {
			found.push(one);

			return;
		}
		// A repeating line shows only what is still to come, so it is never "late".
		for (const when of occurrences(day, every, today))
			found.push({
				...one,
				key: `${one.key}@${when}`,
				day: when,
				repeat:
					every.every === 1
						? `${every.unit}ly`
						: `every ${every.every} ${every.unit}s`,
			});
	};
	/** A line's day; "every day" with no date starts today. */
	const dayOf = (text: string) => {
		const day = dayIn(text, now);
		if (day !== null) return day;

		return repeatOf(text)?.unit === "day" ? today : null;
	};

	// A weekday heading ("## Friday") gives its checks that day.
	let headingDay: number | null = null;
	const lines = note.text.split("\n");
	lines.forEach((line, index) => {
		if (index === 0 || /^\|.*\|$/.test(line.trim())) return;
		const row = parseLine(line);
		if (row.kind === "heading") {
			headingDay =
				WEEKDAY.test(row.text) && !DAY_MONTH.test(row.text)
					? dayIn(row.text, now)
					: null;

			return;
		}
		if (row.kind === "check") {
			if (row.done) return;
			const day = dayOf(row.text) ?? headingDay;
			if (day !== null) add(row.text, day, row.text, index);

			return;
		}
		// Plain lines only count when the day is still ahead: past dates in prose are history.
		const day = dayOf(row.text);
		const repeats = repeatOf(row.text) !== null;
		if (day === null || (day < today && !repeats)) return;
		const todo =
			/^(bring|buy|call|send|submit|pay|book|order|remind|pick|return|finish|email|check|draw|learn|write)\b/i.test(
				row.text,
			);
		const planned =
			/\b(due|deadline|fitting|collect|renew|visit|meeting|review|exam|flight|appointment|deposit)/i.test(
				row.text,
			) &&
			(EXPLICIT.test(row.text) || repeats);
		if (todo || planned) add(row.text, day, row.text, index);
	});

	const grid = gridOf(note.text);
	if (grid) {
		const [header, ...body] = grid;
		const dateColumn = header.findIndex((h) =>
			/\bdue\b|deadline|\bby\b|collect|fitting|renew|expires|next|review/i.test(
				h,
			),
		);
		const settledColumn = header.findIndex((h) =>
			/^(paid|done|settled|received|delivered|sent|status)$/i.test(h),
		);
		body.forEach((row, r) => {
			const day = dateColumn >= 0 ? dayIn(row[dateColumn] ?? "", now) : null;
			if (day === null) return;
			if (settledColumn >= 0 && SETTLED.test(row[settledColumn] ?? "")) return;
			if (
				row.some((cell, c) => c !== dateColumn && /^(paid|done)$/i.test(cell))
			)
				return;
			add(
				row
					.filter((cell, c) => c !== dateColumn && c !== settledColumn && cell)
					.join(" · "),
				day,
				row[dateColumn] ?? "",
				10_000 + r,
			);
		});
	}

	return found;
}

/** Unchecked to-dos with no day: the notebook's plain task list. */
export function openTasksIn(note: Artifact, now: number): OpenTask[] {
	if (
		note.truncated ||
		note.sensitive ||
		note.kind === "folder" ||
		note.isTemplate
	)
		return [];
	const tasks: OpenTask[] = [];
	let headingDay: number | null = null;
	note.text.split("\n").forEach((line, index) => {
		if (index === 0) return;
		const row = parseLine(line);
		if (row.kind === "heading") {
			headingDay = WEEKDAY.test(row.text) ? dayIn(row.text, now) : null;
		} else if (row.kind === "check" && !row.done && row.text.trim()) {
			if (headingDay === null && dayIn(row.text, now) === null) {
				tasks.push({
					key: `${note.id}:${index}`,
					noteId: note.id,
					noteName: note.name,
					label: row.text.trim(),
				});
			}
		}
	});

	return tasks;
}

/** Every dated thing in the notebook, grouped by how near it is. */
export function upcomingOf(notes: Artifact[], now: number): Upcoming {
	const today = midnight(now);
	const all = notes
		.flatMap((note) => datedIn(note, now))
		.sort(
			(a, b) => a.day - b.day || (a.time ?? "").localeCompare(b.time ?? ""),
		);

	return {
		open: notes.flatMap((note) => openTasksIn(note, now)),
		overdue: all.filter((d) => d.day < today),
		today: all.filter((d) => d.day === today),
		week: all.filter((d) => d.day > today && d.day < today + 7 * DAY),
		later: all.filter((d) => d.day >= today + 7 * DAY),
	};
}

/** "10 Dec 2026", the way the Calendar writes a day it puts into a note. */
export function writtenDay(day: number) {
	return new Date(day).toLocaleDateString("en-GB", {
		day: "numeric",
		month: "short",
		year: "numeric",
	});
}

/**
 * The same line moved to another day (and time, when one is given): the date
 * written in it is replaced, a weekday or "tomorrow" becomes the real date, and
 * a line that only had its day from a heading gets the date added at the end.
 * Returns null when the line holds no spot to change it in.
 */
export function moveLine(
	line: string,
	day: number,
	time?: string | null,
): string | null {
	const date = writtenDay(day);
	let hit: RegExpExecArray | null = null;
	for (const pattern of [ISO, DAY_MONTH, MONTH_DAY, RELATIVE, WEEKDAY]) {
		hit = pattern.exec(line);
		if (hit) break;
	}
	let next = hit
		? `${line.slice(0, hit.index)}${date}${line.slice(hit.index + hit[0].length)}`
		: `${line} ${date}`;
	if (time !== undefined) {
		const clock = TIME.exec(next);
		if (time === null) {
			if (clock)
				next = next
					.replace(TIME, "")
					.replace(/\s{2,}/g, " ")
					.trim();
		} else if (clock) {
			next = next.replace(TIME, time);
		} else {
			const at = next.indexOf(date) + date.length;
			next = `${next.slice(0, at)} ${time}${next.slice(at)}`;
		}
	}

	return next;
}

/** What a typed line says besides when: its date, weekday or "tomorrow", and clock time taken out. */
export function withoutWhen(line: string) {
	let text = line;
	for (const pattern of [ISO, DAY_MONTH, MONTH_DAY, RELATIVE, WEEKDAY, TIME])
		text = text.replace(pattern, " ");

	return text
		.replace(/\b(on|at|by)\s*$/i, "")
		.replace(/\s+/g, " ")
		.trim();
}

/** The clock time typed in a line, "12:30", if there is one. */
export function timeIn(line: string) {
	const found = TIME.exec(line);

	return found ? `${found[1].padStart(2, "0")}:${found[2]}` : null;
}
