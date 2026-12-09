import { AlarmIcon } from "@passui/icons/alarm";
import { CalendarCheckIcon } from "@passui/icons/calendar-check";
import { Calendar } from "@passui/react/calendar";
import { cn } from "@passui/react/cn";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { Text } from "@passui/react/text";
import { Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
	type Dated,
	type OpenTask,
	upcomingOf,
} from "@/features/notebooks/dates";
import { useArtifacts } from "@/features/notebooks/notebook";

const DAY = 86_400_000;

/** The system language when it is a real tag; some Linux webviews report "C". */
function validLocale() {
	try {
		return Intl.getCanonicalLocales(navigator.language)[0] ?? "en-US";
	} catch {
		return "en-US";
	}
}

/** A dated item, or a to-do with no day. */
type Row = OpenTask & Partial<Dated>;

/** `YYYY-MM-DD` for a local midnight, the form the calendar uses. */
const keyOf = (when: number) => {
	const d = new Date(when);

	return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const startOfToday = (now: number) => {
	const d = new Date(now);

	return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};

/** "Today", "Tomorrow", "Fri 13 Dec", or how long ago it was. */
export function whenLabel(day: number, now: number) {
	const diff = Math.round((day - startOfToday(now)) / DAY);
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

function ItemRow({
	item,
	late,
	now,
}: {
	item: Row;
	late?: boolean;
	now: number;
}) {
	return (
		<li>
			<Link
				to="/note/$id"
				params={{ id: item.noteId }}
				className="flex min-w-0 items-center gap-3 squircle rounded-xl bg-fill/40 py-2.5 ps-3 pe-3 [--squircle-radius:0.75rem] hover:bg-fill/60"
			>
				<span
					className={cn(
						"grid size-9 shrink-0 place-items-center rounded-lg",
						late ? "bg-danger/12 text-danger" : "bg-accent/12 text-accent",
					)}
				>
					{late ? (
						<AlarmIcon className="size-4.5" aria-hidden />
					) : (
						<CalendarCheckIcon className="size-4.5" aria-hidden />
					)}
				</span>
				<div className="flex min-w-0 grow flex-col">
					<Text
						as="span"
						size="subheadline"
						weight="medium"
						truncate
						dir="auto"
					>
						{item.label}
					</Text>
					<Text as="span" size="caption" tone="secondary" truncate>
						{item.noteName}
					</Text>
				</div>
				<Text
					as="span"
					size="caption"
					tone={late ? undefined : "secondary"}
					className={cn("shrink-0 tabular-nums", late && "text-danger")}
				>
					{item.day !== undefined && late ? whenLabel(item.day, now) : ""}
					{item.time ? ` ${item.time}` : ""}
				</Text>
			</Link>
		</li>
	);
}

function Group({
	title,
	items,
	late,
	now,
}: {
	title: string;
	items: Row[];
	late?: boolean;
	now: number;
}) {
	if (items.length === 0) return null;

	return (
		<div className="grid w-full gap-2">
			<Text
				as="h2"
				size="caption"
				weight="medium"
				tone={late ? undefined : "secondary"}
				className={cn("px-1", late && "text-danger")}
			>
				{title}
			</Text>
			<ul className="m-0 grid w-full list-none gap-2 p-0" aria-label={title}>
				{items.map((item) => (
					<ItemRow key={item.key} item={item} late={late} now={now} />
				))}
			</ul>
		</div>
	);
}

/**
 * The notebook's calendar: a month on top with a dot under every day that has
 * something on it, and the chosen day's list below, like Apple Calendar.
 * Everything comes from days written in the notes.
 */
export function UpcomingPage() {
	const { artifacts } = useArtifacts();
	const now = Date.now();
	const upcoming = upcomingOf(artifacts, now);
	const today = startOfToday(now);
	const [picked, setPicked] = useState(keyOf(today));

	const dated = useMemo(
		() => [
			...upcoming.overdue,
			...upcoming.today,
			...upcoming.week,
			...upcoming.later,
		],
		[upcoming.overdue, upcoming.today, upcoming.week, upcoming.later],
	);
	const byDay = useMemo(() => {
		const map = new Map<string, Dated[]>();
		for (const item of dated) {
			const key = keyOf(item.day);
			map.set(key, [...(map.get(key) ?? []), item]);
		}

		return map;
	}, [dated]);

	// A dot under each day that has something, red when it is already late.
	const dots = [...byDay.entries()]
		.map(([key, items]) => {
			const late = items[0].day < today;

			return `.notables-calendar [data-day="${key}"]::after{content:"";position:absolute;bottom:3px;left:50%;width:5px;height:5px;margin-left:-2.5px;border-radius:9999px;background:var(${late ? "--color-danger" : "--color-accent"})}`;
		})
		.join("");

	const dayItems = byDay.get(picked) ?? [];
	const pickedMs = new Date(`${picked}T00:00:00`).getTime();
	const empty = dated.length === 0 && upcoming.open.length === 0;

	return (
		<section
			aria-label="Calendar"
			className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 pt-4 pb-10"
		>
			<style>{`.notables-calendar [data-day]{position:relative}.notables-calendar [data-selected]::after{background:#fff!important}${dots}`}</style>
			<div className="notables-calendar flex justify-center">
				<Calendar
					label="Calendar"
					locale={validLocale()}
					labels={{ previousMonth: "Previous month", nextMonth: "Next month" }}
					value={picked}
					onValueChange={(day) => day && setPicked(day)}
					className="w-full"
				/>
			</div>

			<Group title="Overdue" items={upcoming.overdue} late now={now} />

			<div className="grid w-full gap-2">
				<Text
					as="h2"
					size="caption"
					weight="medium"
					tone="secondary"
					className="px-1"
				>
					{whenLabel(pickedMs, now) === "Today"
						? "Today"
						: new Date(pickedMs).toLocaleDateString("en-US", {
								weekday: "long",
								day: "numeric",
								month: "long",
							})}
				</Text>
				{dayItems.length > 0 ? (
					<ul
						className="m-0 grid w-full list-none gap-2 p-0"
						aria-label="Chosen day"
					>
						{dayItems.map((item) => (
							<ItemRow
								key={item.key}
								item={item}
								late={item.day < today}
								now={now}
							/>
						))}
					</ul>
				) : (
					<Text size="footnote" tone="secondary" className="px-1">
						Nothing on this day.
					</Text>
				)}
			</div>

			<Group title="To do" items={upcoming.open.slice(0, 40)} now={now} />

			{empty && (
				<Empty>
					<EmptyHeader>
						<EmptyTitle>Nothing on the calendar yet</EmptyTitle>
						<EmptyDescription>
							Write a day in a to-do, like “- [ ] Call the printer Friday” or
							“Pay rent 28 Dec”, or give a table a Due column. It shows up here.
						</EmptyDescription>
					</EmptyHeader>
				</Empty>
			)}
		</section>
	);
}
