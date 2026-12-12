import { IconButton } from "@notables/kernel/components/icon-button";
import { AlarmIcon } from "@passui/icons/alarm";
import { CalendarCheckIcon } from "@passui/icons/calendar-check";
import { CloseIcon } from "@passui/icons/close";
import { cn } from "@passui/react/cn";
import { Text } from "@passui/react/text";
import { Link } from "@tanstack/react-router";
import type { PointerEvent as ReactPointerEvent } from "react";
import {
	memo,
	useCallback,
	useEffect,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { QuickAdd } from "@/features/notebooks/calendar-header-tools";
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
import { type DropAt, dragEvent } from "@/features/notebooks/event-drag";
import { useHolidays } from "@/features/notebooks/holidays";
import { type Artifact, useArtifacts } from "@/features/notebooks/notebook";
import { useReschedule } from "@/features/notebooks/reschedule";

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

const DayCell = memo(function DayCell({
	day,
	today,
	selected,
	holiday,
	events,
	onSelect,
	onOpen,
	onMove,
}: {
	onMove: MoveStart;
	day: number;
	today: boolean;
	selected: boolean;
	holiday?: string;
	events: Event[];
	onSelect: (day: number, cell: HTMLElement) => void;
	onOpen: (day: number) => void;
}) {
	const extra = events.length - MAX_PILLS;

	return (
		<button
			type="button"
			onClick={(event) => onSelect(day, event.currentTarget)}
			data-day={day}
			onDoubleClick={() => onOpen(day)}
			aria-pressed={selected}
			aria-label={`${new Date(day).toDateString()}${events.length ? `, ${events.length} ${events.length === 1 ? "event" : "events"}` : ""}`}
			className={cn(
				"flex min-w-0 flex-col items-stretch gap-1 overflow-hidden rounded-lg px-1.5 py-1.5 text-start transition-colors",
				selected ? "bg-accent/8" : "hover:bg-fill/50",
				"data-[drop]:bg-accent/15 data-[drop]:ring-1 data-[drop]:ring-accent/40",
			)}
		>
			<span
				className={cn(
					"flex size-[1.8em] items-center justify-center self-end rounded-full text-subheadline tabular-nums",
					today
						? "bg-accent font-semibold text-on-accent"
						: selected
							? "font-semibold text-accent-text"
							: holiday
								? "text-danger"
								: "text-label",
				)}
			>
				{new Date(day).getDate()}
			</span>
			<span className="flex min-w-0 flex-col gap-0.5">
				{holiday && (
					<span className="truncate px-1.5 text-caption2 font-medium text-danger">
						{holiday}
					</span>
				)}
				{events.slice(0, MAX_PILLS).map((event) => (
					<span
						key={event.key}
						onPointerDown={(down) => onMove(down, event)}
						className="flex min-w-0 items-center gap-1 truncate rounded-xs px-1.5 py-px text-caption2 leading-snug"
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
});

/** One event in the agenda: a coloured bar, its title, and when and where it comes from. */
function AgendaRow({ event }: { event: Event }) {
	return (
		<Link
			to="/note/$id"
			params={{ id: event.noteId }}
			className="group flex min-w-0 items-center gap-3 rounded-lg py-1.5 hover:bg-fill/40"
		>
			<span
				className="h-8 w-[0.1875rem] shrink-0 rounded-full"
				style={{ background: event.color }}
			/>
			<span className="flex min-w-0 grow flex-col">
				<Text as="span" size="footnote" weight="medium" truncate dir="auto">
					{event.label}
				</Text>
				<Text as="span" size="caption2" tone="secondary" truncate>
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
			<span className="size-[1.125rem] shrink-0 rounded-full border-[1.5px] border-warning/80" />
			<span className="flex min-w-0 grow flex-col">
				<Text as="span" size="footnote" truncate dir="auto">
					{task.label}
				</Text>
				<Text as="span" size="caption2" tone="secondary" truncate>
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
	dense = false,
	onOpen,
}: {
	index: number;
	today: number;
	weekStart: number;
	busy: Set<string>;
	dense?: boolean;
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
			data-mm={index}
			className="flex flex-col gap-1.5 rounded-xl p-1 text-start outline-none transition-colors focus-visible:ring-2 focus-visible:ring-accent/40"
		>
			<span
				className={cn(
					"font-semibold tracking-tight",
					dense ? "text-footnote" : "text-subheadline",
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

					// One node per day (the dot is a pseudo-element): twelve months of these are drawn per year.
					return (
						<span
							key={day}
							data-today={day === today ? "" : undefined}
							className={cn(
								"relative mx-auto flex aspect-square size-full max-h-5 max-w-5 items-center justify-center rounded-full text-caption2 tabular-nums",
								day === today && "bg-accent font-semibold text-on-accent",
								day !== today &&
									busy.has(keyOf(day)) &&
									"after:absolute after:-bottom-px after:size-[0.1875rem] after:rounded-full after:bg-label-tertiary",
							)}
						>
							{new Date(day).getDate()}
						</span>
					);
				})}
			</span>
		</button>
	);
});

/** A year as a thumbnail drawn from dates, painted on one canvas: a thousand SVG nodes per year made the page crawl. */
const YearThumb = memo(function YearThumb({
	year,
	today,
	weekStart,
}: {
	year: number;
	today: number;
	weekStart: number;
}) {
	const ref = useRef<HTMLCanvasElement>(null);

	useLayoutEffect(() => {
		const canvas = ref.current;
		const context = canvas?.getContext("2d");
		if (!canvas || !context) return;
		const resolve = (token: string) => {
			const probe = document.createElement("span");
			probe.style.color = `var(${token})`;
			canvas.parentElement?.append(probe);
			const color = getComputedStyle(probe).color;
			probe.remove();

			return color;
		};
		const accentText = resolve("--color-accent-text");
		const accent = resolve("--color-accent");
		const onAccent = resolve("--color-on-accent");
		const label = resolve("--color-label");
		const family = getComputedStyle(canvas).fontFamily;
		const scale = 3;
		context.setTransform(scale, 0, 0, scale, 0, 0);
		context.clearRect(0, 0, 300, 340);
		const now = new Date(today);

		for (let month = 0; month < 12; month++) {
			const x = (month % 3) * 104;
			const y = Math.floor(month / 3) * 84;
			context.textAlign = "left";
			context.fillStyle = accentText;
			context.font = `600 10px ${family}`;
			context.fillText(
				new Date(year, month, 1).toLocaleDateString("en-US", {
					month: "short",
				}),
				x,
				y + 11,
			);
			const lead = (new Date(year, month, 1).getDay() - weekStart + 7) % 7;
			const length = new Date(year, month + 1, 0).getDate();
			const here = now.getFullYear() === year && now.getMonth() === month;
			context.font = `8px ${family}`;
			context.textAlign = "center";
			for (let i = 0; i < length; i++) {
				const at = i + lead;
				const dx = x + (at % 7) * 12 + 5;
				const dy = y + Math.floor(at / 7) * 10 + 27;
				const mark = here && now.getDate() === i + 1;
				if (mark) {
					context.fillStyle = accent;
					context.beginPath();
					context.arc(dx, dy - 2.5, 6, 0, Math.PI * 2);
					context.fill();
				}
				context.fillStyle = mark ? onAccent : label;
				context.fillText(String(i + 1), dx, dy);
			}
		}
	}, [year, today, weekStart]);

	return (
		<canvas
			ref={ref}
			aria-hidden="true"
			width={900}
			height={1020}
			className="block w-full"
		/>
	);
});

/** One year card in the Years view; the thumbnail is only drawn once the card is near the screen, the card keeps its size without it. */
const YearCard = memo(function YearCard({
	year,
	current,
	selected,
	today,
	weekStart,
	root,
	onOpen,
}: {
	year: number;
	current: boolean;
	selected: boolean;
	today: number;
	weekStart: number;
	root: HTMLElement | null;
	onOpen: (year: number, anchor: HTMLElement) => void;
}) {
	const ref = useRef<HTMLButtonElement>(null);
	const [near, setNear] = useState(false);

	useEffect(() => {
		const element = ref.current;
		if (!element || !root) return;
		const watch = new IntersectionObserver(
			([entry]) => setNear(entry.isIntersecting),
			{ root, rootMargin: "10% 0px" },
		);
		watch.observe(element);

		return () => watch.disconnect();
	}, [root]);

	return (
		<button
			ref={ref}
			type="button"
			data-yr={year}
			aria-label={String(year)}
			aria-current={current ? "date" : undefined}
			aria-pressed={selected}
			onClick={(event) => onOpen(year, event.currentTarget)}
			className={cn(
				"flex min-w-0 flex-col gap-3 rounded-2xl px-2 py-3 text-start outline-none transition-colors hover:bg-fill/40 focus-visible:ring-2 focus-visible:ring-accent/40",
				selected && "bg-fill/30",
			)}
		>
			<span
				className={cn(
					"text-title3 font-semibold tracking-tight tabular-nums",
					current ? "text-accent-text" : "text-label",
				)}
			>
				{year}
			</span>
			<span className="block aspect-[300/340] w-full">
				{near && <YearThumb year={year} today={today} weekStart={weekStart} />}
			</span>
		</button>
	);
});

/** One year of mini months. Far from the screen it is only its heading and a gap of the same height, so decades scroll without drawing every day. */
const YearSection = memo(function YearSection({
	year,
	today,
	weekStart,
	busy,
	dense,
	root,
	eager,
	height,
	onHeight,
	onOpen,
	onOpenYear,
}: {
	year: number;
	today: number;
	weekStart: number;
	busy: Set<string>;
	dense: boolean;
	root: HTMLElement | null;
	eager: boolean;
	height: number | undefined;
	onHeight: (height: number) => void;
	onOpen: (index: number, anchor: HTMLElement) => void;
	onOpenYear: (year: number, anchor: HTMLElement) => void;
}) {
	const ref = useRef<HTMLElement>(null);
	const [near, setNear] = useState(eager);

	useEffect(() => {
		const element = ref.current;
		if (!element || !root) return;
		const watch = new IntersectionObserver(
			([entry]) => setNear(entry.isIntersecting),
			{ root, rootMargin: "70% 0px" },
		);
		watch.observe(element);

		return () => watch.disconnect();
	}, [root]);

	useEffect(() => {
		const element = ref.current;
		if (!element || !near) return;
		const size = new ResizeObserver(() => onHeight(element.offsetHeight));
		size.observe(element);

		return () => size.disconnect();
	}, [near, onHeight]);

	return (
		<section
			ref={ref}
			aria-label={String(year)}
			style={near || !height ? undefined : { height }}
			className={cn("flex flex-col", dense ? "gap-2 pb-6" : "gap-4 pb-10")}
		>
			<h3 data-year={year} className="pt-4 pb-1">
				<button
					type="button"
					onClick={(event) => onOpenYear(year, event.currentTarget)}
					className={cn(
						"rounded-lg font-bold tracking-tight tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-accent/40",
						dense ? "text-title3" : "text-title2",
						year === new Date(today).getFullYear()
							? "text-accent-text"
							: "text-label",
					)}
				>
					{year}
				</button>
			</h3>
			{near && (
				<div
					className={cn(
						"grid gap-y-5",
						dense
							? "grid-cols-3 gap-x-2 @min-[600px]:grid-cols-4 lg:grid-cols-6"
							: "grid-cols-3 gap-x-3 lg:grid-cols-4",
					)}
				>
					{Array.from({ length: 12 }, (_, m) => (
						<MiniMonth
							key={m}
							index={year * 12 + m}
							today={today}
							weekStart={weekStart}
							busy={busy}
							dense={dense}
							onOpen={onOpen}
						/>
					))}
				</div>
			)}
		</section>
	);
});

/** One rem in pixels, for the few places that turn a pointer position into a time. */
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
function TimeGrid({
	days,
	today,
	selected,
	byDay,
	onDay,
	onMove,
}: {
	onMove: MoveStart;
	days: number[];
	today: number;
	selected: number;
	byDay: Map<string, Event[]>;
	onDay: (day: number) => void;
}) {
	const scroller = useRef<HTMLDivElement>(null);
	/** A time clicked on the grid, waiting for a name. */
	const [draft, setDraft] = useState<{
		day: number;
		time: string;
		x: number;
		y: number;
	} | null>(null);
	const [now, setNow] = useState(() => new Date());
	useEffect(() => {
		const timer = setInterval(() => setNow(new Date()), 60_000);

		return () => clearInterval(timer);
	}, []);
	const first = days[0];
	// Open an hour before now on today, otherwise at the working day.
	useLayoutEffect(() => {
		// Open an hour above the day's first timed event; with none, an hour before now.
		const starts = days.flatMap((day) =>
			(byDay.get(keyOf(day)) ?? [])
				.filter((e) => e.time)
				.map((e) => Number((e.time as string).split(":")[0])),
		);
		const hour = starts.length
			? Math.max(0, Math.min(...starts) - 1)
			: days.includes(today)
				? Math.max(0, now.getHours() - 1)
				: 7;
		scroller.current?.scrollTo({
			top: Math.max(0, (hour * HOUR - 0.9) * remPx()),
		});
	}, [first]);
	const allDay = days.map((day) =>
		(byDay.get(keyOf(day)) ?? []).filter((e) => !e.time),
	);
	const hasTimed = days.some((day) =>
		(byDay.get(keyOf(day)) ?? []).some((e) => e.time),
	);
	const minutes = (time: string) => {
		const [h, m] = time.split(":").map(Number);

		return h * 60 + m;
	};
	const hourName = (hour: number) =>
		new Date(2000, 0, 1, hour).toLocaleTimeString("en-US", { hour: "numeric" });

	return (
		<div className="flex min-h-0 grow flex-col">
			<div className="flex border-b border-separator/60 px-4 md:px-6">
				<span style={{ width: `${GUTTER}rem` }} className="shrink-0" />
				{days.map((day) => (
					<button
						type="button"
						key={day}
						onClick={() => onDay(day)}
						className="flex min-w-0 flex-1 flex-col items-center gap-0.5 pb-1.5"
					>
						<span className="text-caption2 font-semibold tracking-wide text-label-tertiary uppercase">
							{new Date(day).toLocaleDateString("en-US", { weekday: "short" })}
						</span>
						<span
							className={cn(
								"flex size-[1.7em] items-center justify-center rounded-full text-title3 tabular-nums",
								day === today
									? "bg-accent font-semibold text-on-accent"
									: day === selected && days.length > 1
										? "bg-fill font-semibold"
										: "text-label",
							)}
						>
							{new Date(day).getDate()}
						</span>
					</button>
				))}
			</div>
			<div
				className={cn(
					"flex min-h-0 overflow-y-auto border-b border-separator/60 px-4 md:px-6",
					hasTimed ? "shrink-0" : "grow",
				)}
			>
				<span
					style={{ width: `${GUTTER}rem` }}
					className="shrink-0 pt-2 pr-2 text-end text-caption2 text-label-tertiary"
				>
					{hasTimed ? "all-day" : ""}
				</span>
				{allDay.map((list, i) => (
					<div
						key={days[i]}
						className="flex min-w-0 flex-1 flex-col gap-1 border-s border-separator/50 px-1 py-2"
					>
						{(hasTimed && days.length > 1 ? list.slice(0, 3) : list).map(
							(event) => (
								<Link
									key={event.key}
									to="/note/$id"
									params={{ id: event.noteId }}
									className="rounded-md px-2 py-1 text-caption leading-snug font-medium"
									style={{
										background: `color-mix(in srgb, ${event.color} 16%, transparent)`,
										borderInlineStart: `3px solid ${event.color}`,
										color: `color-mix(in srgb, ${event.color} 75%, var(--color-label))`,
									}}
								>
									<span
										className={
											hasTimed && days.length > 1
												? "block truncate"
												: "line-clamp-3"
										}
									>
										{event.label}
									</span>
								</Link>
							),
						)}
						{hasTimed && days.length > 1 && list.length > 3 && (
							<span className="px-2 text-caption2 text-label-tertiary">
								{list.length - 3} more
							</span>
						)}
					</div>
				))}
			</div>
			{hasTimed && (
				<div
					ref={scroller}
					className="min-h-0 grow overflow-y-auto px-4 md:px-6"
				>
					<div className="relative flex" style={{ height: `${HOUR * 24}rem` }}>
						<div
							style={{ width: `${GUTTER}rem` }}
							className="relative shrink-0"
						>
							{Array.from({ length: 23 }, (_, i) => (
								<span
									key={i}
									style={{ top: `${(i + 1) * HOUR - 0.45}rem` }}
									className="absolute right-2 text-caption2 text-label-tertiary tabular-nums"
								>
									{hourName(i + 1)}
								</span>
							))}
						</div>
						<div className="relative flex min-w-0 grow">
							{Array.from({ length: 24 }, (_, i) => (
								<span
									key={i}
									style={{ top: `${i * HOUR}rem` }}
									className="pointer-events-none absolute inset-x-0 border-t border-separator/50"
								/>
							))}
							{days.map((day) => {
								const timed = (byDay.get(keyOf(day)) ?? [])
									.filter((e) => e.time)
									.map((e) => ({ e, start: minutes(e.time ?? "00:00") }))
									.sort((a, b) => a.start - b.start);
								// Overlapping events go side by side: each takes the first lane that is free.
								const ends: number[] = [];
								const placed = timed.map(({ e, start }) => {
									let lane = ends.findIndex((end) => end <= start);
									if (lane < 0) lane = ends.length;
									ends[lane] = start + 60;

									return { e, start, lane };
								});
								const lanes = Math.max(1, ends.length);

								return (
									<div
										key={day}
										data-col={day}
										className="relative min-w-0 flex-1 border-s border-separator/50"
										onClick={(event) => {
											if (event.target !== event.currentTarget) return;
											const box = event.currentTarget.getBoundingClientRect();
											const minutesAt =
												Math.floor(
													((event.clientY - box.top) / (HOUR * remPx())) * 2,
												) * 30;
											setDraft({
												day,
												time: `${String(Math.floor(minutesAt / 60)).padStart(2, "0")}:${String(minutesAt % 60).padStart(2, "0")}`,
												x:
													event.clientX -
													box.left +
													event.currentTarget.offsetLeft,
												y: (minutesAt / 60) * HOUR,
											});
										}}
									>
										{draft?.day === day && (
											<>
												<span
													style={{
														top: `${(minutes(draft.time) / 60) * HOUR + 0.06}rem`,
														height: `${HOUR / 2 - 0.12}rem`,
													}}
													className="pointer-events-none absolute inset-x-0.5 rounded-md bg-accent/20"
												/>
												<div
													style={{
														top: `${Math.min(draft.y + HOUR / 2, HOUR * 24 - 9.5)}rem`,
														left: Math.min(6, 0),
													}}
													className="absolute z-20 w-72 rounded-xl bg-paper p-3 shadow-lg ring-1 ring-separator/60"
													onClick={(event) => event.stopPropagation()}
													onKeyDown={(event) => {
														if (event.key === "Escape") setDraft(null);
													}}
												>
													<QuickAdd
														picked={day}
														time={draft.time}
														close={() => setDraft(null)}
													/>
												</div>
											</>
										)}
										{day === today && (
											<span
												style={{
													top: `${((now.getHours() * 60 + now.getMinutes()) / 60) * HOUR}rem`,
												}}
												className="pointer-events-none absolute inset-x-0 z-10 h-px bg-danger"
											>
												<span className="absolute -start-1 -top-0.5 size-1.5 rounded-full bg-danger" />
											</span>
										)}
										{placed.map(({ e, start, lane }) => (
											<Link
												key={e.key}
												to="/note/$id"
												params={{ id: e.noteId }}
												draggable={false}
												onPointerDown={(down) => onMove(down, e)}
												style={{
													top: `${(start / 60) * HOUR + 0.06}rem`,
													height: `${HOUR - 0.19}rem`,
													left: `${(lane / lanes) * 100}%`,
													width: `calc(${100 / lanes}% - 0.125rem)`,
													background: `color-mix(in srgb, ${e.color} 18%, var(--color-paper))`,
													borderInlineStart: `0.1875rem solid ${e.color}`,
													color: `color-mix(in srgb, ${e.color} 75%, var(--color-label))`,
												}}
												className="absolute overflow-hidden rounded-md px-1.5 py-0.5 text-caption2 leading-snug font-medium"
											>
												<span className="block truncate">{e.label}</span>
												<span className="block truncate opacity-75">
													{clock(e.time ?? "00:00")}
												</span>
											</Link>
										))}
									</div>
								);
							})}
						</div>
					</div>
				</div>
			)}
		</div>
	);
}

/** One month: its name and its weeks. Memoised, so choosing a day redraws one month, not thirty-seven. */
const MonthBlock = memo(function MonthBlock({
	index,
	today,
	todayIndex,
	weekStart,
	selected,
	byDay,
	holidays,
	onSelect,
	onOpen,
	onMove,
}: {
	onMove: MoveStart;
	index: number;
	today: number;
	todayIndex: number;
	weekStart: number;
	/** The chosen day when it is in this month, otherwise null. */
	selected: number | null;
	byDay: Map<string, Event[]>;
	holidays: Map<string, string>;
	onSelect: (day: number, cell: HTMLElement) => void;
	onOpen: (day: number) => void;
}) {
	const month = index % 12;

	return (
		<section
			aria-label={new Date(monthStart(index)).toLocaleDateString("en-US", {
				month: "long",
				year: "numeric",
			})}
			className="pb-2"
			// Off-screen months are skipped by layout and paint; 'auto' remembers each one's real height.
			style={{ contentVisibility: "auto", containIntrinsicSize: "auto 32rem" }}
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
					...(Math.floor(index / 12) !== new Date(today).getFullYear()
						? { year: "numeric" }
						: {}),
				})}
			</h3>
			{weeksOf(index, weekStart).map((week) => (
				<div
					key={week[0]}
					className="grid min-h-[5.75rem] max-md:min-h-[4rem] grid-cols-7 border-t border-separator/60"
				>
					{week.map((day) =>
						new Date(day).getMonth() === month ? (
							<DayCell
								key={day}
								day={day}
								today={day === today}
								selected={day === selected}
								holiday={holidays.get(keyOf(day))}
								events={byDay.get(keyOf(day)) ?? NONE}
								onSelect={onSelect}
								onOpen={onOpen}
								onMove={onMove}
							/>
						) : (
							<span key={day} />
						),
					)}
				</div>
			))}
		</section>
	);
});

/**
 * The notebook's calendar, as the old Notables drew it: months one after
 * another, each under its name, a pill per event inside its day, and the
 * chosen day's list in a panel beside. Every event is a day written in a note.
 */
export function UpcomingPage() {
	const { artifacts } = useArtifacts();
	const now = useMemo(() => Date.now(), []);
	const today = useMemo(() => startOfDay(now), [now]);
	const weekStart = useMemo(firstWeekday, []);
	const upcoming = useMemo(() => upcomingOf(artifacts, now), [artifacts, now]);
	const { selected: chosen, view, panel } = useCalendar();
	const selected = chosen ?? today;
	const reschedule = useReschedule();
	const latest = useRef(reschedule);
	latest.current = reschedule;
	/** Stable, so the memoised months keep their props. */
	const moveInMonth = useCallback<MoveStart>(
		(down, event) =>
			dragEvent(down, event.label, event.color, monthAt, (at) => {
				if (at.day !== event.day) void latest.current(event, at.day);
			}),
		[],
	);
	const moveInGrid = useCallback<MoveStart>(
		(down, event) =>
			dragEvent(down, event.label, event.color, gridAt, (at) => {
				if (at.day !== event.day || at.time !== event.time)
					void latest.current(event, at.day, at.time);
			}),
		[],
	);
	const setSelected = (day: number) => setCalendar({ selected: day });
	/** Stable, so the memoised days are not redrawn by every click or scroll. */
	const pick = useCallback((day: number, cell: HTMLElement) => {
		const box = stage.current?.getBoundingClientRect();
		const at = cell.getBoundingClientRect();
		if (box) {
			const width = remPx() * 18;
			const right = at.right - box.left + 8;
			setAnchor({
				left:
					right + width <= box.width
						? right
						: Math.max(8, at.left - box.left - 8 - width),
				below: at.top - box.top > box.height * 0.5,
				top: at.top - box.top,
				bottom: box.bottom - at.bottom,
				height: box.height,
			});
		}
		setCalendar({ selected: day, panel: true });
	}, []);
	const open = useCallback((day: number) => {
		setCalendar({
			view: "day",
			selected: day,
			visible: monthIndexOf(day),
			zoom: { dir: "in", origin: "target" },
		});
	}, []);
	const scroller = useRef<HTMLDivElement | null>(null);
	/** The scrolling list as state too, so each year can watch whether it is near the screen. */
	const [root, setRoot] = useState<HTMLElement | null>(null);
	const attach = useCallback((element: HTMLDivElement | null) => {
		scroller.current = element;
		setRoot(element);
	}, []);
	/** What one year measures at each zoom level, so the years not drawn keep their place. */
	const [heights, setHeights] = useState<{ year?: number; years?: number }>({});
	const stage = useRef<HTMLDivElement>(null);
	/** Where the clicked day sits in the page, so the panel opens beside it and never over it. */
	const [anchor, setAnchor] = useState<{
		left: number;
		below: boolean;
		top: number;
		bottom: number;
		height: number;
	} | null>(null);
	const todayIndex = monthIndexOf(today);
	const months = Array.from(
		{ length: BEFORE + AFTER + 1 },
		(_, i) => todayIndex - BEFORE + i,
	);

	const holidays = useHolidays(
		Math.floor(months[0] / 12),
		Math.floor(months[months.length - 1] / 12),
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
				label: item.time
					? item.label
							.replace(/\s*\b\d{1,2}:\d{2}\b(\s*[ap]m\b)?/i, "")
							.replace(/\s{2,}/g, " ")
							.trim() || item.label
					: item.label,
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
					: `[data-year="${Math.floor(index / 12)}"]`;
		const heading = list?.querySelector<HTMLElement>(selector);
		if (!list || !heading) return;
		const offset =
			heading.getBoundingClientRect().top - list.getBoundingClientRect().top;
		list.scrollTo({
			top: list.scrollTop + offset - 4,
			behavior: smooth ? "smooth" : "auto",
		});
	};

	const depth = { years: 0, year: 1, month: 2, week: 3, day: 4 };
	/** Switches level, keeping the chosen day; the header's Day/Week/Month/Year control calls this. */
	const setView = (next: CalendarView, day?: number) => {
		const at = day ?? calendarAtom.get().selected ?? today;
		setCalendar({
			view: next,
			selected: next === "year" || next === "years" ? at : at,
			visible: monthIndexOf(at),
			zoom: {
				dir: depth[next] > depth[calendarAtom.get().view] ? "in" : "out",
				origin: "target",
			},
		});
	};

	/** Zooms to another level, growing out of the thing that was tapped. */
	const zoomTo = (next: CalendarView, index: number, anchor?: HTMLElement) => {
		const box = scroller.current?.getBoundingClientRect();
		const at = anchor?.getBoundingClientRect();
		const origin =
			box && at
				? `${((at.left + at.width / 2 - box.left) / box.width) * 100}% ${((at.top + at.height / 2 - box.top) / box.height) * 100}%`
				: "target";
		setCalendar({
			view: next,
			visible: index,
			zoom: {
				dir: depth[next] > depth[view] ? "in" : "out",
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

	// The old calendar's keys: d, w, m, y.
	useEffect(() => {
		const onKey = (event: KeyboardEvent) => {
			const target = event.target as HTMLElement;
			if (event.metaKey || event.ctrlKey || event.altKey) return;
			if (target.closest("input, textarea, [contenteditable]")) return;
			const next = (
				{ d: "day", w: "week", m: "month", y: "year" } as Record<
					string,
					CalendarView
				>
			)[event.key];
			if (next) setView(next);
		};
		window.addEventListener("keydown", onKey);

		return () => window.removeEventListener("keydown", onKey);
	}, []);

	/** Puts the shown month on screen (centred in the year views) and, when the zoom has no tapped thing to grow from, grows it out of today's day. */
	/** Until this time, scroll positions come from landing, not from the reader, so they must not move the shown month. */
	const settling = useRef(0);
	const aim = (retarget: boolean) => {
		const list = scroller.current;
		if (!list) return;
		settling.current = performance.now() + 500;
		const at = calendarAtom.get().visible ?? todayIndex;
		if (view === "years") {
			// Years is a picker of year numbers: centre the current one and grow out of it.
			const tile = list.querySelector<HTMLElement>(
				`[data-yr="${Math.floor(at / 12)}"]`,
			);
			if (!tile) return;
			const rect = tile.getBoundingClientRect();
			const box = list.getBoundingClientRect();
			list.scrollTop += rect.top + rect.height / 2 - (box.top + box.height / 2);
			const zoom = calendarAtom.get().zoom;
			if (retarget && zoom?.origin === "target")
				setCalendar({
					zoom: {
						...zoom,
						origin: `${rect.left + rect.width / 2 - box.left}px ${rect.top + rect.height / 2 - box.top}px`,
					},
				});
			return;
		}
		goTo(at, false);
		const month = list.querySelector<HTMLElement>(`[data-mm="${at}"]`);
		if (month && view !== "month") {
			const rect = month.getBoundingClientRect();
			const box = list.getBoundingClientRect();
			list.scrollTop += rect.top + rect.height / 2 - (box.top + box.height / 2);
		}
		const zoom = calendarAtom.get().zoom;
		if (!retarget || zoom?.origin !== "target") return;
		const target =
			view === "month"
				? list.querySelector<HTMLElement>(
						`[data-day="${calendarAtom.get().selected ?? today}"]`,
					)
				: (month?.querySelector<HTMLElement>("[data-today]") ?? month);
		if (!target) return;
		const rect = target.getBoundingClientRect();
		const box = list.getBoundingClientRect();
		setCalendar({
			zoom: {
				...zoom,
				origin: `${rect.left + rect.width / 2 - box.left}px ${rect.top + rect.height / 2 - box.top}px`,
			},
		});
	};

	// Each zoom level starts at the month or year being shown; the page settles once it has grown in.
	useLayoutEffect(() => {
		aim(true);
		const settle = setTimeout(() => aim(false), view === "month" ? 700 : 150);
		calendarControls.setView = (next) => setView(next);
		calendarControls.today = () => {
			setCalendar({ selected: today, visible: todayIndex });
			goTo(todayIndex, true);
		};
		calendarControls.step = (n) => {
			const at = calendarAtom.get().visible ?? todayIndex;
			if (view === "day" || view === "week") {
				const next = addDays(
					calendarAtom.get().selected ?? today,
					n * (view === "week" ? 7 : 1),
				);
				setCalendar({ selected: next, visible: monthIndexOf(next) });
			} else goTo(view === "month" ? at + n : at + n * 12, true);
		};
		calendarControls.zoomOut = () => {
			const at = calendarAtom.get().visible ?? todayIndex;
			if (view === "day") zoomTo("week", at);
			else if (view === "week") zoomTo("month", at);
			else if (view === "month") zoomTo("year", at);
			else if (view === "year") zoomTo("years", at);
		};
		return () => clearTimeout(settle);
	}, [view]);

	// Once a year's real height is known the gaps for the others are exact, so land on the right year again.
	useLayoutEffect(() => {
		if (view === "year" || view === "years") aim(false);
	}, [heights.year, heights.years]);

	/** Pinch or Ctrl+wheel: out goes up a level; in goes into whatever is under the pointer. */
	const pinch = useRef((_dir: "in" | "out", _x: number, _y: number) => {});
	pinch.current = (dir, x, y) => {
		if (dir === "out") return calendarControls.zoomOut();
		const under = document.elementFromPoint(x, y);
		const at = calendarAtom.get().visible ?? todayIndex;
		if (view === "years") {
			const tile = under?.closest<HTMLElement>("[data-yr]");
			const year = tile ? Number(tile.dataset.yr) : Math.floor(at / 12);
			zoomTo("year", year * 12 + (at % 12), tile ?? undefined);
		} else if (view === "month") {
			// Years, then months, then a week, then a day.
			const cell = under?.closest<HTMLElement>("[data-day]");
			const day = cell
				? Number(cell.dataset.day)
				: monthIndexOf(calendarAtom.get().selected ?? today) === at
					? (calendarAtom.get().selected ?? today)
					: monthStart(at);
			setCalendar({ selected: day });
			zoomTo("week", monthIndexOf(day), cell ?? undefined);
		} else if (view === "week") {
			zoomTo("day", calendarAtom.get().visible ?? todayIndex);
		} else if (view === "year") {
			const month = under?.closest<HTMLElement>("[data-mm]");
			zoomTo(
				"month",
				month ? Number(month.dataset.mm) : at,
				month ?? undefined,
			);
		}
	};
	useEffect(() => {
		const element = stage.current;
		if (!element) return;
		let last = 0;
		let sum = 0;
		const step = (dir: "in" | "out", x: number, y: number) => {
			const now = performance.now();
			if (now - last < 450) return;
			last = now;
			sum = 0;
			pinch.current(dir, x, y);
		};
		// A trackpad pinch arrives as Ctrl+wheel, and so does Ctrl+mouse wheel.
		const onWheel = (event: WheelEvent) => {
			if (!event.ctrlKey) return;
			event.preventDefault();
			sum += event.deltaY;
			if (Math.abs(sum) < 30) return;
			step(sum < 0 ? "in" : "out", event.clientX, event.clientY);
		};
		let start = 0;
		let done = false;
		const gap = (event: TouchEvent) =>
			Math.hypot(
				event.touches[0].clientX - event.touches[1].clientX,
				event.touches[0].clientY - event.touches[1].clientY,
			);
		const onStart = (event: TouchEvent) => {
			if (event.touches.length !== 2) return;
			start = gap(event);
			done = false;
		};
		const onMove = (event: TouchEvent) => {
			if (event.touches.length !== 2 || done || !start) return;
			const ratio = gap(event) / start;
			if (ratio < 1.25 && ratio > 0.8) return;
			done = true;
			step(
				ratio > 1 ? "in" : "out",
				(event.touches[0].clientX + event.touches[1].clientX) / 2,
				(event.touches[0].clientY + event.touches[1].clientY) / 2,
			);
		};
		// WebKit reports a pinch as gesture events and would zoom the whole page; take it over.
		let scaled = false;
		const onGestureStart = (event: globalThis.Event) => {
			event.preventDefault();
			scaled = false;
		};
		const onGestureChange = (event: globalThis.Event) => {
			event.preventDefault();
			const scale = (event as globalThis.Event & { scale: number }).scale;
			if (scaled || (scale < 1.25 && scale > 0.8)) return;
			scaled = true;
			const at = event as globalThis.Event & {
				clientX?: number;
				clientY?: number;
			};
			step(
				scale > 1 ? "in" : "out",
				at.clientX ?? window.innerWidth / 2,
				at.clientY ?? window.innerHeight / 2,
			);
		};
		const keepPage = (event: KeyboardEvent) => {
			// Ctrl and + / - / 0 would zoom the whole window too.
			if (
				(event.ctrlKey || event.metaKey) &&
				["+", "=", "-", "_", "0"].includes(event.key)
			)
				event.preventDefault();
		};
		window.addEventListener("wheel", onWheel, {
			passive: false,
			capture: true,
		});
		window.addEventListener("gesturestart", onGestureStart, { passive: false });
		window.addEventListener("gesturechange", onGestureChange, {
			passive: false,
		});
		window.addEventListener("gestureend", onGestureStart, { passive: false });
		window.addEventListener("keydown", keepPage);
		element.addEventListener("touchstart", onStart, { passive: true });
		element.addEventListener("touchmove", onMove, { passive: true });

		return () => {
			window.removeEventListener("wheel", onWheel, { capture: true });
			window.removeEventListener("gesturestart", onGestureStart);
			window.removeEventListener("gesturechange", onGestureChange);
			window.removeEventListener("gestureend", onGestureStart);
			window.removeEventListener("keydown", keepPage);
			element.removeEventListener("touchstart", onStart);
			element.removeEventListener("touchmove", onMove);
		};
	}, []);

	const frame = useRef(0);
	/** Reading positions on every scroll event forces layout each time; once a frame is plenty. */
	const onScroll = () => {
		if (frame.current) return;
		frame.current = requestAnimationFrame(() => {
			frame.current = 0;
			measure();
		});
	};
	const measure = () => {
		const element = scroller.current;
		if (!element) return;
		// The panel is pinned to the day that was clicked, so scrolling the months away closes it.
		if (calendarAtom.get().panel) setCalendar({ panel: false });
		if (performance.now() < settling.current) return;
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

	const weekDays = useMemo(() => {
		const first = addDays(
			selected,
			-((new Date(selected).getDay() - weekStart + 7) % 7),
		);

		return Array.from({ length: 7 }, (_, i) => addDays(first, i));
	}, [selected, weekStart]);
	const busy = useMemo(() => new Set(byDay.keys()), [byDay]);
	// Every year is in the list; only the ones near the screen draw their days.
	const thisYear = new Date(today).getFullYear();
	const years = useMemo(
		() => Array.from({ length: 121 }, (_, i) => thisYear - 60 + i),
		[thisYear],
	);
	const eagerYear = Math.floor((calendarAtom.get().visible ?? todayIndex) / 12);
	const yearKey = view === "years" ? "years" : "year";
	const reportHeight = useCallback(
		(height: number) =>
			setHeights((prev) =>
				Math.abs((prev[yearKey] ?? 0) - height) < 2
					? prev
					: { ...prev, [yearKey]: height },
			),
		[yearKey],
	);
	const openMonth = useCallback(
		(index: number, anchor: HTMLElement) => zoomTo("month", index, anchor),
		[],
	);
	const openYear = useCallback(
		(year: number, anchor: HTMLElement) =>
			zoomTo(
				"year",
				year * 12 + ((calendarAtom.get().visible ?? todayIndex) % 12),
				anchor,
			),
		[todayIndex],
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
			<div
				ref={stage}
				style={{ touchAction: "pan-x pan-y" }}
				className="relative flex min-h-0 grow flex-col"
			>
				<div className="flex min-h-0 min-w-0 grow flex-col">
					{(view === "day" || view === "week") && (
						<TimeGrid
							key={view}
							days={view === "day" ? [selected] : weekDays}
							today={today}
							selected={selected}
							byDay={byDay}
							onMove={moveInGrid}
							onDay={(day) => {
								setSelected(day);
								if (view === "week") setView("day", day);
							}}
						/>
					)}
					{view === "month" && (
						<div className="grid grid-cols-7 border-b border-separator/60 px-4 pb-1.5 max-md:pt-3 md:px-6">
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
					{view !== "day" && view !== "week" && (
						<div
							key={view}
							ref={attach}
							onScroll={onScroll}
							style={{
								transformOrigin:
									!zoom || zoom.origin === "target" ? "50% 35%" : zoom.origin,
							}}
							className={cn(
								"@container/years min-h-0 grow overflow-y-auto px-4 [overflow-anchor:none] md:px-6",
								zoom &&
									(zoom.dir === "out"
										? "animate-[calendar-zoom-out_260ms_ease-out]"
										: "animate-[calendar-zoom-in_260ms_ease-out]"),
							)}
						>
							{view === "years" && (
								<div className="grid grid-cols-2 gap-x-5 gap-y-6 py-4 @min-[600px]/years:grid-cols-3 @min-[980px]/years:grid-cols-4">
									{years.map((year) => (
										<YearCard
											key={year}
											year={year}
											current={year === thisYear}
											selected={year === eagerYear}
											today={today}
											weekStart={weekStart}
											root={root}
											onOpen={openYear}
										/>
									))}
								</div>
							)}
							{view === "year" &&
								years.map((year) => (
									<YearSection
										key={year}
										year={year}
										today={today}
										weekStart={weekStart}
										busy={busy}
										dense={false}
										root={root}
										eager={Math.abs(year - eagerYear) <= 1}
										height={heights[yearKey]}
										onHeight={reportHeight}
										onOpen={openMonth}
										onOpenYear={openYear}
									/>
								))}
							{view === "month" &&
								months.map((index) => (
									<MonthBlock
										key={index}
										index={index}
										today={today}
										todayIndex={todayIndex}
										weekStart={weekStart}
										selected={
											monthIndexOf(selected) === index ? selected : null
										}
										byDay={byDay}
										holidays={holidays}
										onSelect={pick}
										onOpen={open}
										onMove={moveInMonth}
									/>
								))}
						</div>
					)}
				</div>

				{view === "month" && panel && (
					<aside
						aria-label="Day"
						style={
							anchor
								? {
										left: anchor.left,
										...(anchor.below
											? {
													bottom: anchor.bottom,
													maxHeight: anchor.height - anchor.bottom - 36,
												}
											: {
													top: Math.max(36, anchor.top),
													maxHeight:
														anchor.height - Math.max(36, anchor.top) - 12,
												}),
									}
								: undefined
						}
						className={cn(
							"absolute z-20 flex w-72 flex-col gap-5 overflow-y-auto rounded-2xl bg-paper p-4 shadow-[0_12px_40px_-8px_rgb(0_0_0/0.28)] ring-1 ring-separator/60",
							!anchor && "end-3 top-9 bottom-3 max-w-[calc(100%-1.5rem)]",
						)}
					>
						<IconButton
							label="Close"
							className="absolute! end-3! top-3! z-10 size-7! rounded-full bg-fill!"
							onClick={() => setCalendar({ panel: false })}
						>
							<CloseIcon />
						</IconButton>
						<section className="flex flex-col gap-2">
							<div className="flex flex-col">
								<Text
									as="h2"
									size="subheadline"
									weight="semibold"
									className="tracking-tight"
								>
									{heading}
								</Text>
								<Text size="caption" tone="secondary">
									{new Date(selected).toLocaleDateString("en-US", {
										weekday: "long",
										month: "long",
										day: "numeric",
										year: "numeric",
									})}
								</Text>
								<span className="mt-1 flex gap-1">
									{(["day", "week"] as const).map((next) => (
										<button
											type="button"
											key={next}
											onClick={() => setView(next)}
											className="rounded-full bg-fill/60 px-2 py-px text-caption2 font-medium text-accent-text transition-colors hover:bg-fill"
										>
											{next === "day" ? "Day" : "Week"}
										</button>
									))}
								</span>
							</div>
							{dayEvents.length === 0 ? (
								<div className="rounded-xl bg-fill/40 px-3 py-3">
									<Text size="footnote" tone="secondary">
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

						{upcoming.open.length > 0 && selected === today && (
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
