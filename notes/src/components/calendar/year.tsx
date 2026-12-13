import { cn } from "@passui/react/cn";
import { memo, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
	addDays,
	keyOf,
	monthIndexOf,
	monthStart,
} from "@/features/notebooks/calendar-layout";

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
		<canvas ref={ref} width={900} height={1020} className="block w-full" />
	);
});

/** One year card in the Years view; the thumbnail is only drawn once the card is near the screen, the card keeps its size without it. */
export const YearCard = memo(function YearCard({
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
export const YearSection = memo(function YearSection({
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
