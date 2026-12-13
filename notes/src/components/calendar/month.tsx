import { cn } from "@passui/react/cn";
import { Text } from "@passui/react/text";
import { Link } from "@tanstack/react-router";
import { memo } from "react";
import {
	clock,
	type Event,
	keyOf,
	MAX_PILLS,
	type MoveStart,
	monthStart,
	NONE,
	weeksOf,
} from "@/features/notebooks/calendar-layout";
import type { OpenTask } from "@/features/notebooks/dates";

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
export function AgendaRow({ event }: { event: Event }) {
	return (
		<Link
			to="/$id"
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

export function TaskRow({ task }: { task: OpenTask }) {
	return (
		<Link
			to="/$id"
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

export const MonthBlock = memo(function MonthBlock({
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
