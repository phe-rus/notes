import { cn } from "@passui/react/cn";
import { Link } from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { QuickAdd } from "@/components/calendar/header-tools";
import {
	clock,
	type Event,
	GUTTER,
	HOUR,
	keyOf,
	type MoveStart,
	remPx,
} from "@/features/notebooks/calendar-layout";
export function TimeGrid({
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
									to="/$id"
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
									>
										<button
											type="button"
											aria-label={`Add event on ${new Date(day).toLocaleDateString()}`}
											className="absolute inset-0 h-full w-full cursor-default bg-transparent"
											onClick={(event) => {
												if (event.target !== event.currentTarget) return;
												const box = event.currentTarget.getBoundingClientRect();
												const minutesAt =
													event.detail === 0
														? 9 * 60
														: Math.floor(
																((event.clientY - box.top) / (HOUR * remPx())) *
																	2,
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
										/>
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
													role="dialog"
													aria-label="New calendar event"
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
												to="/$id"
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
