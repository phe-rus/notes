import { IconButton } from "@notables/kernel/components/icon-button";
import { AlarmIcon } from "@passui/icons/alarm";
import { CalendarCheckIcon } from "@passui/icons/calendar-check";
import { CloseIcon } from "@passui/icons/close";
import { cn } from "@passui/react/cn";
import { Text } from "@passui/react/text";
import { createFileRoute } from "@tanstack/react-router";
import {
	useCallback,
	useEffect,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { AgendaRow, MonthBlock, TaskRow } from "@/components/calendar/month";
import { TimeGrid } from "@/components/calendar/time-grid";
import { YearCard, YearSection } from "@/components/calendar/year";
import {
	AFTER,
	addDays,
	BEFORE,
	colorOf,
	type Event,
	firstWeekday,
	gridAt,
	keyOf,
	type MoveStart,
	monthAt,
	monthIndexOf,
	monthStart,
	remPx,
	startOfDay,
	whenLabel,
} from "@/features/notebooks/calendar-layout";
import {
	type CalendarView,
	calendarAtom,
	calendarControls,
	setCalendar,
	useCalendar,
} from "@/features/notebooks/calendar-state";
import { upcomingOf } from "@/features/notebooks/dates";
import { dragEvent } from "@/features/notebooks/event-drag";
import { useHolidays } from "@/features/notebooks/holidays";
import {
	artifactsQueryOptions,
	useArtifacts,
} from "@/features/notebooks/notebook";
import { useReschedule } from "@/features/notebooks/reschedule";
export const Route = createFileRoute("/_notes/upcoming")({
	staticData: { title: "Calendar" },
	loader: ({ context }) => context.queryClient.query(artifactsQueryOptions),
	component: RouteComponent,
});
function RouteComponent() {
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
