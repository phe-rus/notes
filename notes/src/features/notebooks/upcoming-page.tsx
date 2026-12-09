import { AlarmIcon } from "@passui/icons/alarm";
import { CalendarCheckIcon } from "@passui/icons/calendar-check";
import { cn } from "@passui/react/cn";
import { Text } from "@passui/react/text";
import { Link } from "@tanstack/react-router";
import { memo, useLayoutEffect, useMemo, useRef } from "react";
import {
	type CalendarView,
	calendarAtom,
	calendarControls,
	setCalendar,
	useCalendar,
} from "@/features/notebooks/calendar-state";
import {
	type Dated,
	type OpenTask,
	upcomingOf,
} from "@/features/notebooks/dates";
import { type Artifact, useArtifacts } from "@/features/notebooks/notebook";

const DAY = 86_400_000;
const MAX_PILLS = 3;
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

function DayCell({
	day,
	today,
	selected,
	events,
	onSelect,
}: {
	day: number;
	today: boolean;
	selected: boolean;
	events: Event[];
	onSelect: () => void;
}) {
	const extra = events.length - MAX_PILLS;

	return (
		<button
			type="button"
			onClick={onSelect}
			aria-pressed={selected}
			aria-label={`${new Date(day).toDateString()}${events.length ? `, ${events.length} ${events.length === 1 ? "event" : "events"}` : ""}`}
			className={cn(
				"flex min-w-0 flex-col items-stretch gap-1 overflow-hidden rounded-lg px-1.5 py-1.5 text-start transition-colors",
				selected ? "bg-accent/8" : "hover:bg-fill/50",
			)}
		>
			<span
				className={cn(
					"flex size-7 items-center justify-center self-end rounded-full text-footnote tabular-nums",
					today
						? "bg-accent font-semibold text-on-accent"
						: selected
							? "font-semibold text-accent-text"
							: "text-label",
				)}
			>
				{new Date(day).getDate()}
			</span>
			<span className="flex min-w-0 flex-col gap-0.5">
				{events.slice(0, MAX_PILLS).map((event) => (
					<span
						key={event.key}
						className="flex min-w-0 items-center gap-1 truncate rounded-xs px-1.5 py-px text-[11.5px] leading-[16px]"
						style={{
							background: `color-mix(in srgb, ${event.color} 16%, transparent)`,
							color: `color-mix(in srgb, ${event.color} 75%, var(--color-label))`,
						}}
					>
						{event.time && (
							<span className="shrink-0 font-medium tabular-nums opacity-80">
								{clock(event.time)}
							</span>
						)}
						<span className="truncate font-medium">{event.label}</span>
					</span>
				))}
				{extra > 0 && (
					<span className="px-1.5 text-caption2 text-label-tertiary">
						{extra} more
					</span>
				)}
			</span>
		</button>
	);
}

/** One event in the agenda: a coloured bar, its title, and when and where it comes from. */
function AgendaRow({ event }: { event: Event }) {
	return (
		<Link
			to="/note/$id"
			params={{ id: event.noteId }}
			className="group flex min-w-0 items-center gap-3 rounded-lg py-1.5 hover:bg-fill/40"
		>
			<span
				className="h-10 w-[3px] shrink-0 rounded-full"
				style={{ background: event.color }}
			/>
			<span className="flex min-w-0 grow flex-col">
				<Text as="span" size="subheadline" weight="medium" truncate dir="auto">
					{event.label}
				</Text>
				<Text as="span" size="caption" tone="secondary" truncate>
					{event.time ? `${clock(event.time)} · ` : "All day · "}
					{event.noteName}
				</Text>
			</span>
		</Link>
	);
}

function TaskRow({ task }: { task: OpenTask }) {
	return (
		<Link
			to="/note/$id"
			params={{ id: task.noteId }}
			className="flex min-w-0 items-center gap-3 rounded-lg py-1.5 hover:bg-fill/40"
		>
			<span className="size-[22px] shrink-0 rounded-full border-2 border-warning/80" />
			<span className="flex min-w-0 grow flex-col">
				<Text as="span" size="subheadline" truncate dir="auto">
					{task.label}
				</Text>
				<Text as="span" size="caption" tone="secondary" truncate>
					{task.noteName}
				</Text>
			</span>
		</Link>
	);
}

/** One month in the year view: its name, the weekday letters and a dot under busy days. */
const MiniMonth = memo(function MiniMonth({
	index,
	today,
	weekStart,
	busy,
	onOpen,
}: {
	index: number;
	today: number;
	weekStart: number;
	busy: Set<string>;
	onOpen: (index: number, anchor: HTMLElement) => void;
}) {
	const month = index % 12;
	const letters = Array.from({ length: 7 }, (_, i) =>
		new Date(2023, 0, 1 + ((weekStart + i) % 7)).toLocaleDateString("en-US", {
			weekday: "narrow",
		}),
	);

	return (
		<button
			type="button"
			onClick={(event) => onOpen(index, event.currentTarget)}
			className="flex flex-col gap-1.5 rounded-xl p-1 text-start transition-colors hover:bg-fill/40"
		>
			<span
				className={cn(
					"text-subheadline font-semibold tracking-tight",
					index === monthIndexOf(today) && "text-accent-text",
				)}
			>
				{new Date(monthStart(index)).toLocaleDateString("en-US", {
					month: "long",
				})}
			</span>
			<span className="grid grid-cols-7 text-center text-caption2 font-semibold text-label-tertiary">
				{letters.map((letter, i) => (
					<span key={`${letter}${i}`}>{letter}</span>
				))}
			</span>
			<span className="grid grid-cols-7 gap-y-px">
				{Array.from({ length: 42 }, (_, i) => {
					const first = monthStart(index);
					const lead = (new Date(first).getDay() - weekStart + 7) % 7;
					const day = addDays(first, i - lead);
					if (new Date(day).getMonth() !== month) return <span key={day} />;

					return (
						<span
							key={day}
							className="relative flex aspect-square items-center justify-center text-caption2 tabular-nums"
						>
							<span
								className={cn(
									"flex size-full max-h-5 max-w-5 items-center justify-center rounded-full",
									day === today && "bg-accent font-semibold text-on-accent",
								)}
							>
								{new Date(day).getDate()}
							</span>
							{busy.has(keyOf(day)) && day !== today && (
								<span className="absolute bottom-0 size-[3px] rounded-full bg-label-tertiary" />
							)}
						</span>
					);
				})}
			</span>
		</button>
	);
});

/** A year as a thumbnail drawn from dates, for the Years view. */
const YearPreview = memo(function YearPreview({
	year,
	today,
	weekStart,
}: {
	year: number;
	today: number;
	weekStart: number;
}) {
	return (
		<svg aria-hidden="true" viewBox="0 0 300 340" className="block w-full">
			{Array.from({ length: 12 }, (_, month) => {
				const first = new Date(year, month, 1).getTime();
				const lead = (new Date(first).getDay() - weekStart + 7) % 7;

				return (
					<g
						key={month}
						transform={`translate(${(month % 3) * 104} ${Math.floor(month / 3) * 84})`}
					>
						<text
							x="0"
							y="11"
							fill="var(--color-accent-text)"
							style={{ fontSize: 10 }}
							fontWeight="600"
						>
							{new Date(first).toLocaleDateString("en-US", { month: "short" })}
						</text>
						{Array.from({ length: 42 }, (_, i) => {
							const day = addDays(first, i - lead);
							if (new Date(day).getMonth() !== month) return null;
							const dx = (i % 7) * 12 + 5;
							const dy = Math.floor(i / 7) * 10 + 27;

							return (
								<g key={day}>
									{day === today && (
										<circle
											cx={dx}
											cy={dy - 2.5}
											r="6"
											fill="var(--color-accent)"
										/>
									)}
									<text
										x={dx}
										y={dy}
										textAnchor="middle"
										style={{ fontSize: 8 }}
										fill={
											day === today ? "var(--color-on-accent)" : "currentColor"
										}
									>
										{new Date(day).getDate()}
									</text>
								</g>
							);
						})}
					</g>
				);
			})}
		</svg>
	);
});

/**
 * The notebook's calendar, as the old Notables drew it: months one after
 * another, each under its name, a pill per event inside its day, and the
 * chosen day's list in a panel beside. Every event is a day written in a note.
 */
export function UpcomingPage() {
	const { artifacts } = useArtifacts();
	const now = Date.now();
	const today = startOfDay(now);
	const weekStart = firstWeekday();
	const upcoming = upcomingOf(artifacts, now);
	const { selected: chosen, view } = useCalendar();
	const selected = chosen ?? today;
	const setSelected = (day: number) => setCalendar({ selected: day });
	const scroller = useRef<HTMLDivElement>(null);
	const todayIndex = monthIndexOf(today);
	const months = Array.from(
		{ length: BEFORE + AFTER + 1 },
		(_, i) => todayIndex - BEFORE + i,
	);

	const events = useMemo(() => {
		const byId = new Map(artifacts.map((a) => [a.id, a]));

		return [
			...upcoming.overdue,
			...upcoming.today,
			...upcoming.week,
			...upcoming.later,
		].map((item): Event => {
			const note = byId.get(item.noteId);

			return {
				...item,
				color: note ? colorOf(byId, note) : "oklch(0.62 0.17 20)",
			};
		});
	}, [
		artifacts,
		upcoming.overdue,
		upcoming.today,
		upcoming.week,
		upcoming.later,
	]);
	const byDay = useMemo(() => {
		const map = new Map<string, Event[]>();
		for (const event of events) {
			const key = keyOf(event.day);
			map.set(key, [...(map.get(key) ?? []), event]);
		}

		return map;
	}, [events]);

	/** Scrolls so a month's (or year's) name sits at the top of the list. */
	const goTo = (index: number, smooth = true, within: CalendarView = view) => {
		const list = scroller.current;
		const selector =
			within === "month"
				? `[data-month="${index}"]`
				: within === "year"
					? `[data-year="${Math.floor(index / 12)}"]`
					: `[data-yr="${Math.floor(index / 12)}"]`;
		const heading = list?.querySelector<HTMLElement>(selector);
		if (!list || !heading) return;
		const offset =
			heading.getBoundingClientRect().top - list.getBoundingClientRect().top;
		list.scrollTo({
			top: list.scrollTop + offset - 4,
			behavior: smooth ? "smooth" : "auto",
		});
	};

	/** Zooms to another level, growing out of the thing that was tapped. */
	const zoomTo = (next: CalendarView, index: number, anchor?: HTMLElement) => {
		const box = scroller.current?.getBoundingClientRect();
		const at = anchor?.getBoundingClientRect();
		const origin =
			box && at
				? `${((at.left + at.width / 2 - box.left) / box.width) * 100}% ${((at.top + at.height / 2 - box.top) / box.height) * 100}%`
				: "50% 35%";
		setCalendar({
			view: next,
			visible: index,
			zoom: {
				dir:
					next === "month"
						? "in"
						: next === "year" && view === "years"
							? "in"
							: "out",
				origin,
			},
		});
	};

	// Open on the current month, and give the header's buttons something to move.
	useLayoutEffect(() => {
		setCalendar({ view: "month", visible: todayIndex, selected: today });
		return () =>
			setCalendar({ visible: null, selected: null, view: "month", zoom: null });
	}, [todayIndex, today]);

	// Each zoom level starts at the month or year being shown; the page settles once it has grown in.
	useLayoutEffect(() => {
		goTo(calendarAtom.get().visible ?? todayIndex, false);
		const settle = setTimeout(
			() => goTo(calendarAtom.get().visible ?? todayIndex, false),
			view === "month" ? 700 : 150,
		);
		calendarControls.today = () => {
			setCalendar({ selected: today, visible: todayIndex });
			goTo(todayIndex, true);
		};
		calendarControls.step = (n) => {
			const at = calendarAtom.get().visible ?? todayIndex;
			goTo(view === "month" ? at + n : at + n * 12, true);
		};
		calendarControls.zoomOut = () => {
			const at = calendarAtom.get().visible ?? todayIndex;
			if (view === "month") zoomTo("year", at);
			else if (view === "year") zoomTo("years", at);
		};
		return () => clearTimeout(settle);
	}, [view]);

	const onScroll = () => {
		const element = scroller.current;
		if (!element) return;
		const top = element.getBoundingClientRect().top + 60;
		if (view === "years") return;
		if (view === "year") {
			let year = Math.floor(months[0] / 12);
			for (const heading of element.querySelectorAll<HTMLElement>(
				"[data-year]",
			)) {
				if (heading.getBoundingClientRect().top <= top)
					year = Number(heading.dataset.year);
			}
			const at = calendarAtom.get().visible ?? todayIndex;
			if (Math.floor(at / 12) !== year)
				setCalendar({ visible: year * 12 + (at % 12) });

			return;
		}
		let current = months[0];
		for (const heading of element.querySelectorAll<HTMLElement>(
			"[data-month]",
		)) {
			if (heading.getBoundingClientRect().top <= top) {
				current = Number(heading.dataset.month);
			}
		}
		if (current !== calendarAtom.get().visible)
			setCalendar({ visible: current });
	};

	const busy = useMemo(() => new Set(byDay.keys()), [byDay]);
	const years = Array.from(
		{
			length:
				Math.floor(months[months.length - 1] / 12) -
				Math.floor(months[0] / 12) +
				1,
		},
		(_, i) => Math.floor(months[0] / 12) + i,
	);
	const zoom = useCalendar().zoom;
	const names = Array.from({ length: 7 }, (_, i) =>
		new Date(2023, 0, 1 + ((weekStart + i) % 7)).toLocaleDateString("en-US", {
			weekday: "short",
		}),
	);
	const dayEvents = byDay.get(keyOf(selected)) ?? [];
	const overdue = events.filter(
		(e) => e.day < today && keyOf(e.day) !== keyOf(selected),
	);
	const near = whenLabel(selected, now);
	const heading = ["Today", "Tomorrow", "Yesterday"].includes(near)
		? near
		: new Date(selected).toLocaleDateString("en-US", { weekday: "long" });

	return (
		<section aria-label="Calendar" className="flex h-full min-h-0 flex-col">
			<div className="flex min-h-0 grow flex-col md:flex-row">
				<div className="flex min-h-0 min-w-0 grow flex-col">
					{view === "month" && (
						<div className="grid grid-cols-7 border-b border-separator/60 px-4 pb-1.5 md:px-6">
							{names.map((name) => (
								<span
									key={name}
									className="text-center text-caption2 font-semibold tracking-wide text-label-tertiary uppercase md:pr-2 md:text-right"
								>
									{name}
								</span>
							))}
						</div>
					)}
					<div
						key={view}
						ref={scroller}
						onScroll={onScroll}
						style={{ transformOrigin: zoom?.origin ?? "50% 35%" }}
						className={cn(
							"min-h-0 grow overflow-y-auto px-4 [overflow-anchor:none] md:px-6",
							zoom &&
								(zoom.dir === "out"
									? "animate-[calendar-zoom-out_260ms_ease-out]"
									: "animate-[calendar-zoom-in_260ms_ease-out]"),
						)}
					>
						{view === "years" && (
							<div className="grid grid-cols-2 gap-x-5 gap-y-6 py-2 @min-[600px]:grid-cols-3 lg:grid-cols-4">
								{years.map((year) => (
									<button
										type="button"
										key={year}
										data-yr={year}
										onClick={(event) =>
											zoomTo(
												"year",
												year * 12 +
													((calendarAtom.get().visible ?? todayIndex) % 12),
												event.currentTarget,
											)
										}
										className={cn(
											"flex flex-col gap-3 rounded-2xl px-2 py-3 text-start transition-colors hover:bg-fill/40",
											year ===
												Math.floor(
													(calendarAtom.get().visible ?? todayIndex) / 12,
												) && "bg-fill/30",
										)}
									>
										<span
											className={cn(
												"text-title3 font-semibold tracking-tight tabular-nums",
												year === new Date(today).getFullYear()
													? "text-accent-text"
													: "text-label",
											)}
										>
											{year}
										</span>
										<YearPreview
											year={year}
											today={today}
											weekStart={weekStart}
										/>
									</button>
								))}
							</div>
						)}
						{view === "year" &&
							years.map((year) => (
								<section
									key={year}
									aria-label={String(year)}
									className="flex flex-col gap-4 pb-10"
								>
									<h3
										data-year={year}
										className={cn(
											"pt-4 pb-1 text-title2 font-bold tracking-tight tabular-nums",
											year === new Date(today).getFullYear() &&
												"text-accent-text",
										)}
									>
										{year}
									</h3>
									<div className="grid grid-cols-3 gap-x-3 gap-y-5 lg:grid-cols-4">
										{Array.from({ length: 12 }, (_, m) => (
											<MiniMonth
												key={m}
												index={year * 12 + m}
												today={today}
												weekStart={weekStart}
												busy={busy}
												onOpen={(index, anchor) =>
													zoomTo("month", index, anchor)
												}
											/>
										))}
									</div>
								</section>
							))}
						{view === "month" &&
							months.map((index) => {
								const month = index % 12;

								return (
									<section
										key={index}
										aria-label={new Date(monthStart(index)).toLocaleDateString(
											"en-US",
											{ month: "long", year: "numeric" },
										)}
										className="pb-2"
									>
										<h3
											data-month={index}
											className={cn(
												"pt-4 pb-1.5 text-title3 font-bold tracking-tight md:text-title2",
												index === todayIndex && "text-accent-text",
											)}
										>
											{new Date(monthStart(index)).toLocaleDateString("en-US", {
												month: "long",
												...(Math.floor(index / 12) !==
												new Date(today).getFullYear()
													? { year: "numeric" }
													: {}),
											})}
										</h3>
										{weeksOf(index, weekStart).map((week) => (
											<div
												key={week[0]}
												className="grid min-h-[92px] grid-cols-7 border-t border-separator/60"
											>
												{week.map((day) =>
													new Date(day).getMonth() === month ? (
														<DayCell
															key={day}
															day={day}
															today={day === today}
															selected={day === selected}
															events={byDay.get(keyOf(day)) ?? []}
															onSelect={() => setSelected(day)}
														/>
													) : (
														<span key={day} />
													),
												)}
											</div>
										))}
									</section>
								);
							})}
					</div>
				</div>

				{view === "month" && (
					<aside
						aria-label="Day"
						className="flex min-h-0 flex-col gap-6 overflow-y-auto border-t border-separator/60 px-4 py-4 md:w-[340px] md:shrink-0 md:border-t-0 md:border-s md:px-5"
					>
						<section className="flex flex-col gap-2">
							<div className="flex flex-col">
								<Text
									as="h2"
									size="body"
									weight="semibold"
									className="tracking-tight"
								>
									{heading}
								</Text>
								<Text size="footnote" tone="secondary">
									{new Date(selected).toLocaleDateString("en-US", {
										weekday: "long",
										month: "long",
										day: "numeric",
										year: "numeric",
									})}
								</Text>
							</div>
							{dayEvents.length === 0 ? (
								<div className="rounded-3xl bg-fill/40 px-4 py-4">
									<Text size="subheadline" tone="secondary">
										Nothing planned.
									</Text>
								</div>
							) : (
								<div className="flex flex-col">
									{dayEvents.map((event) => (
										<AgendaRow key={event.key} event={event} />
									))}
								</div>
							)}
						</section>

						{overdue.length > 0 && (
							<section className="flex flex-col gap-1">
								<Text
									as="h3"
									size="caption"
									weight="semibold"
									className="text-danger"
								>
									Overdue
								</Text>
								{overdue.slice(0, 12).map((event) => (
									<div key={event.key} className="flex items-center gap-1">
										<AlarmIcon
											className="size-4 shrink-0 text-danger"
											aria-hidden
										/>
										<div className="min-w-0 grow">
											<AgendaRow event={event} />
										</div>
									</div>
								))}
							</section>
						)}

						{upcoming.open.length > 0 && (
							<section className="flex flex-col gap-1">
								<Text as="h3" size="caption" weight="semibold" tone="secondary">
									To do
								</Text>
								{upcoming.open.slice(0, 20).map((task) => (
									<TaskRow key={task.key} task={task} />
								))}
							</section>
						)}
						{events.length === 0 && upcoming.open.length === 0 && (
							<Text
								size="footnote"
								tone="secondary"
								className="flex items-center gap-2"
							>
								<CalendarCheckIcon className="size-4" aria-hidden />
								Write a day in a to-do and it shows up here.
							</Text>
						)}
					</aside>
				)}
			</div>
		</section>
	);
}
