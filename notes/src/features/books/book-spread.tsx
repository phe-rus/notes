import {
	useCallback,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import { BlockView, type Place, typeStyle } from "./chapter-pages";
import type { Block } from "./reader-blocks";
import type { ReaderLook } from "./reader-look";
import { THEMES, type Theme } from "./reader-theme";

const TOP = 88;
const BOTTOM = 76;
const SPREAD_FROM = 900;
const SERIF = "Newsreader, 'New York', 'Iowan Old Style', Georgia, serif";

type Side = "left" | "right";

/**
 * One printed page. The chapter flows into columns exactly one page wide and this
 * window shows column `n`, so every page is cut from the same layout.
 */
function Page({
	blocks,
	n,
	total,
	side,
	pw,
	h,
	cw,
	ch,
	look,
	theme,
	head,
	winRef,
}: {
	blocks: Block[];
	n: number;
	total: number;
	side: Side;
	pw: number;
	h: number;
	cw: number;
	ch: number;
	look: ReaderLook;
	theme: Theme;
	head: string;
	winRef?: React.RefObject<HTMLDivElement | null>;
}) {
	const local = useRef<HTMLDivElement>(null);
	const win = winRef ?? local;
	// biome-ignore lint/correctness/useExhaustiveDependencies: reposition after every layout change
	useLayoutEffect(() => {
		if (win.current) win.current.scrollLeft = Math.max(0, n) * cw;
	});
	const edge = (pw - cw) / 2;
	const real = n >= 0 && n < total;
	const headStyle = {
		position: "absolute",
		top: 40,
		insetInline: edge,
		fontFamily: SERIF,
		fontSize: 13,
		letterSpacing: 0.5,
		color: theme.head,
		textTransform: "uppercase",
		textAlign: side === "left" ? "left" : "right",
		whiteSpace: "nowrap",
		overflow: "hidden",
		textOverflow: "ellipsis",
	} as const;

	return (
		<div
			style={{
				position: "relative",
				width: pw,
				height: h,
				overflow: "hidden",
				background: `linear-gradient(${side === "left" ? 90 : 270}deg, ${theme.page} 90%, ${theme.gutter})`,
			}}
		>
			{real && <div style={headStyle}>{head}</div>}
			<div
				ref={win}
				style={{
					...typeStyle(look, theme.ink),
					position: "absolute",
					left: edge,
					top: TOP,
					width: cw,
					height: ch,
					overflow: "hidden",
					columnWidth: cw,
					columnGap: 0,
					columnFill: "auto",
				}}
			>
				{blocks.map((block, index) => (
					// biome-ignore lint/suspicious/noArrayIndexKey: blocks are positional
					<BlockView key={index} block={block} index={index} padded={false} />
				))}
			</div>
			{real && (
				<div
					style={{
						position: "absolute",
						bottom: 30,
						insetInline: 0,
						textAlign: "center",
						fontFamily: SERIF,
						fontSize: 13,
						color: theme.head,
					}}
				>
					{n + 1}
				</div>
			)}
		</div>
	);
}

type Turn = { dir: -1 | 1 };

/**
 * Page flip: a two page spread on wide windows, one page on narrow ones, and a real
 * leaf that turns. Where you are is a block and a ratio, never a page number.
 */
export function BookSpread({
	blocks,
	look,
	start,
	bookTitle,
	chapterTitle,
	onPlace,
	onEdge,
}: {
	blocks: Block[];
	look: ReaderLook;
	start: Place;
	bookTitle: string;
	chapterTitle: string;
	onPlace: (place: Place, atEnd: boolean) => void;
	onEdge: (direction: -1 | 1) => void;
}) {
	const theme = THEMES[look.theme];
	const frame = useRef<HTMLDivElement>(null);
	const leaf = useRef<HTMLDivElement>(null);
	const shadeFront = useRef<HTMLDivElement>(null);
	const shadeBack = useRef<HTMLDivElement>(null);
	const cast = useRef<HTMLDivElement>(null);
	const leftWin = useRef<HTMLDivElement>(null);
	const anchor = useRef<Place>(start);
	const [size, setSize] = useState({ w: 0, h: 0 });
	const [total, setTotal] = useState(1);
	const [cur, setCur] = useState<number | null>(null);
	const [turn, setTurn] = useState<Turn | null>(null);

	const two = size.w >= SPREAD_FROM;
	const step = two ? 2 : 1;
	const pw = two ? Math.floor(size.w / 2) : size.w;
	const cw = Math.max(120, Math.min(pw - 112, 560));
	const h = size.h;
	const ch = Math.max(120, h - TOP - BOTTOM);
	const at = cur ?? 0;

	useEffect(() => {
		const el = frame.current;
		if (!el) return;
		const observer = new ResizeObserver(() =>
			setSize({ w: el.clientWidth, h: el.clientHeight }),
		);
		observer.observe(el);
		setSize({ w: el.clientWidth, h: el.clientHeight });
		return () => observer.disconnect();
	}, []);

	// After any change of look or window: count the pages, then return to the same place.
	// biome-ignore lint/correctness/useExhaustiveDependencies: these are the layout inputs
	useLayoutEffect(() => {
		const win = leftWin.current;
		if (!win || size.w === 0) return;
		const pages = Math.max(1, Math.ceil(win.scrollWidth / cw));
		setTotal(pages);
		const item = win.querySelector<HTMLElement>(
			`[data-b="${anchor.current.block}"]`,
		);
		let page = item
			? Math.floor(item.offsetLeft / cw)
			: Math.floor(anchor.current.ratio * pages);
		page = Math.min(Math.max(page, 0), pages - 1);
		setCur(page - (two ? page % 2 : 0));
	}, [size.w, size.h, cw, ch, two, look.size, look.spacing, look.font, blocks]);

	// Tell the book where the reader is, once the page has settled.
	useEffect(() => {
		const win = leftWin.current;
		if (cur === null || turn || !win) return;
		let block = 0;
		for (const item of win.querySelectorAll<HTMLElement>("[data-b]")) {
			block = Number(item.dataset.b);
			if (item.offsetLeft >= cur * cw - 1) break;
		}
		const place = { block, ratio: total > 1 ? cur / (total - 1) : 0 };
		anchor.current = place;
		onPlace(place, cur + step >= total);
	}, [cur, turn, cw, total, step, onPlace]);

	const go = useCallback(
		(dir: -1 | 1) => {
			if (turn || cur === null) return;
			const target = cur + dir * step;
			if (target < 0 || target >= total) {
				onEdge(dir);
				return;
			}
			setTurn({ dir });
		},
		[cur, onEdge, step, total, turn],
	);

	// Run the leaf. WAAPI on transform and opacity only, so it never touches layout.
	useLayoutEffect(() => {
		if (!turn || !leaf.current) return;
		const forward = turn.dir === 1;
		const ms = two ? 680 : 360;
		const easing = "cubic-bezier(0.4, 0, 0.2, 1)";
		const sign = forward ? -1 : 1;
		const frames: Keyframe[] = two
			? [
					{ transform: "rotateY(0deg)" },
					{ transform: `rotateY(${sign * 180}deg)` },
				]
			: forward
				? [
						{ transform: "rotateY(0deg)", opacity: 1 },
						{ transform: "rotateY(-70deg)", opacity: 0 },
					]
				: [
						{ transform: "rotateY(-70deg)", opacity: 0 },
						{ transform: "rotateY(0deg)", opacity: 1 },
					];
		const main = leaf.current.animate(frames, {
			duration: ms,
			easing,
			fill: "forwards",
		});
		const dim = (
			el: HTMLElement | null,
			from: number,
			to: number,
			peak = false,
		) =>
			el?.animate(
				peak
					? [{ opacity: 0 }, { opacity: to, offset: 0.5 }, { opacity: 0 }]
					: [{ opacity: from }, { opacity: to }],
				{ duration: ms, easing, fill: "forwards" },
			);
		dim(shadeFront.current, 0, 0.5);
		dim(shadeBack.current, 0.5, 0);
		dim(cast.current, 0, 0.45, true);
		let done = false;
		main.onfinish = () => {
			if (done) return;
			done = true;
			setCur((c) => (c === null ? c : c + turn.dir * step));
			setTurn(null);
		};
		return () => {
			done = true;
			main.cancel();
		};
	}, [turn, two, step]);

	useEffect(() => {
		const el = frame.current;
		if (!el) return;
		let last = 0;
		const onWheel = (e: WheelEvent) => {
			e.preventDefault();
			const now = performance.now();
			const delta =
				Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
			if (now - last < 500 || Math.abs(delta) < 8) return;
			last = now;
			go(delta > 0 ? 1 : -1);
		};
		const onKey = (e: KeyboardEvent) => {
			if (
				e.target instanceof HTMLElement &&
				/input|textarea|select/i.test(e.target.tagName)
			)
				return;
			if (
				e.key === "ArrowRight" ||
				e.key === "PageDown" ||
				(e.key === " " && !e.shiftKey)
			) {
				e.preventDefault();
				go(1);
			} else if (
				e.key === "ArrowLeft" ||
				e.key === "PageUp" ||
				(e.key === " " && e.shiftKey)
			) {
				e.preventDefault();
				go(-1);
			}
		};
		el.addEventListener("wheel", onWheel, { passive: false });
		window.addEventListener("keydown", onKey);
		return () => {
			el.removeEventListener("wheel", onWheel);
			window.removeEventListener("keydown", onKey);
		};
	}, [go]);

	const page = (n: number, side: Side, winRef?: typeof leftWin) => (
		<Page
			blocks={blocks}
			n={n}
			total={total}
			side={side}
			pw={pw}
			h={h}
			cw={cw}
			ch={ch}
			look={look}
			theme={theme}
			head={side === "left" && two ? bookTitle : chapterTitle}
			winRef={winRef}
		/>
	);

	const fwd = turn?.dir === 1;
	const cover = (side: Side): React.CSSProperties => ({
		position: "absolute",
		top: 0,
		left: side === "left" ? 0 : pw,
		width: pw,
		height: h,
	});
	const face: React.CSSProperties = {
		position: "absolute",
		inset: 0,
		backfaceVisibility: "hidden",
		WebkitBackfaceVisibility: "hidden",
	};
	const shade = (towards: "left" | "right"): React.CSSProperties => ({
		position: "absolute",
		inset: 0,
		pointerEvents: "none",
		opacity: 0,
		background: `linear-gradient(${towards === "right" ? 90 : 270}deg, rgba(40,30,0,0), rgba(40,30,0,0.28))`,
	});

	return (
		<div
			ref={frame}
			className="relative min-h-0 grow overflow-hidden"
			style={{ background: theme.desk }}
		>
			<div style={{ position: "absolute", inset: 0, perspective: 2600 }}>
				{two ? (
					<>
						<div style={cover("left")}>
							{page(turn && !fwd ? at - 2 : at, "left", leftWin)}
						</div>
						<div style={cover("right")}>
							{page(turn && fwd ? at + 3 : at + 1, "right")}
						</div>
						<div
							style={{
								position: "absolute",
								left: pw,
								top: 0,
								width: 1,
								height: h,
								background: theme.spine,
							}}
						/>
						{turn && (
							<>
								<div
									ref={cast}
									style={{
										...cover(fwd ? "right" : "left"),
										pointerEvents: "none",
										opacity: 0,
										background: `linear-gradient(${fwd ? 90 : 270}deg, rgba(40,30,0,0.3), rgba(40,30,0,0) 55%)`,
									}}
								/>
								<div
									ref={leaf}
									style={{
										...cover(fwd ? "right" : "left"),
										transformStyle: "preserve-3d",
										transformOrigin: fwd ? "0 50%" : "100% 50%",
									}}
								>
									<div style={face}>
										{page(fwd ? at + 1 : at, fwd ? "right" : "left")}
										<div
											ref={shadeFront}
											style={shade(fwd ? "right" : "left")}
										/>
									</div>
									<div style={{ ...face, transform: "rotateY(180deg)" }}>
										{page(fwd ? at + 2 : at - 1, fwd ? "left" : "right")}
										<div
											ref={shadeBack}
											style={shade(fwd ? "left" : "right")}
										/>
									</div>
								</div>
							</>
						)}
					</>
				) : (
					<>
						<div style={cover("left")}>
							{page(turn && fwd ? at + 1 : at, "left", leftWin)}
						</div>
						{turn && (
							<div
								ref={leaf}
								style={{
									...cover("left"),
									transformOrigin: "0 50%",
									willChange: "transform",
								}}
							>
								{page(fwd ? at : at - 1, "left")}
							</div>
						)}
					</>
				)}
			</div>
			<button
				type="button"
				aria-label="Previous page"
				className="absolute inset-y-0 start-0 w-[18%] cursor-w-resize"
				onClick={() => go(-1)}
			/>
			<button
				type="button"
				aria-label="Next page"
				className="absolute inset-y-0 end-0 w-[18%] cursor-e-resize"
				onClick={() => go(1)}
			/>
		</div>
	);
}
