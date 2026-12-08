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

/** The board's page, 853 by 960: text starts 150 down, ends 140 up, 96 in from the sides. */
const clamp = (n: number, lo: number, hi: number) =>
	Math.min(hi, Math.max(lo, n));
/** A page is turned by a fold tilted 7 degrees, as drawn. */
const TILT = 7;
const TAN = Math.tan((TILT * Math.PI) / 180);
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
	top,
	bottom,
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
	top: number;
	bottom: number;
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
		top: Math.max(48, top - 46),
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
					top,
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
						bottom: Math.round(bottom * 0.6),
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
	const under = useRef<HTMLDivElement>(null);
	const flap = useRef<HTMLDivElement>(null);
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
	const h = size.h;
	const scale = clamp(h / 960, 0.62, 1);
	const top = Math.round(150 * scale);
	const bottom = Math.round(140 * scale);
	const pad = Math.round(96 * clamp(pw / 853, 0.55, 1));
	const cw = Math.max(120, Math.min(pw - 2 * pad, 560));
	const ch = Math.max(120, h - top - bottom);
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

	// Turn the page, as the board draws it: a fold tilted 7 degrees runs from the outer
	// edge toward the spine, the leaf folds back over what it leaves, and the next page
	// shows beneath. Only clip, transform and opacity change, so layout is never touched.
	useLayoutEffect(() => {
		if (!turn) return;
		const W = two ? pw * 2 : pw;
		const forward = turn.dir === 1;
		const reduced = window.matchMedia(
			"(prefers-reduced-motion: reduce)",
		).matches;
		const ms = reduced ? 1 : two ? 760 : 460;
		const reach = two ? W / 2 : W;
		const ease = (t: number) =>
			t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
		const apply = (p: number) => {
			const d = p * reach;
			const x = forward ? W - d : d;
			const slant = h * TAN;
			const xb = forward ? x - slant : x + slant;
			// The last stretch hands over to the new page: the leaf fades, the page beneath fills.
			const q = clamp((p - 0.88) / 0.12, 0, 1);
			const u = under.current;
			if (u) {
				const poly = forward
					? [x * (1 - q), 0, W, 0, W, h, xb * (1 - q), h]
					: [0, 0, x + (W - x) * q, 0, xb + (W - xb) * q, h, 0, h];
				u.style.clipPath = `polygon(${poly[0]}px ${poly[1]}px, ${poly[2]}px ${poly[3]}px, ${poly[4]}px ${poly[5]}px, ${poly[6]}px ${poly[7]}px)`;
			}
			const f = flap.current;
			if (f) {
				f.style.left = `${forward ? x - d : x}px`;
				f.style.width = `${d}px`;
				f.style.transform = `rotate(${forward ? TILT : -TILT}deg)`;
				f.style.opacity = String(1 - q);
			}
			const c = cast.current;
			if (c) {
				c.style.left = `${forward ? x : x - 56}px`;
				c.style.transform = `rotate(${forward ? TILT : -TILT}deg)`;
				c.style.opacity = String(clamp(p * 6, 0, 1) * (1 - q));
			}
		};
		apply(0);
		const t0 = performance.now();
		let raf = 0;
		const tick = (now: number) => {
			const t = clamp((now - t0) / ms, 0, 1);
			apply(ease(t));
			if (t < 1) {
				raf = requestAnimationFrame(tick);
				return;
			}
			setCur((c) => (c === null ? c : c + turn.dir * step));
			setTurn(null);
		};
		raf = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(raf);
	}, [turn, two, pw, h, step]);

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
			top={top}
			bottom={bottom}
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
	const spine = (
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
	);
	const tall = Math.ceil(h / Math.cos((TILT * Math.PI) / 180)) + 60;
	// The back of the leaf: light at its free edge, darker toward the fold, with a soft edge shadow.
	const back = (dir: 90 | 270) =>
		`linear-gradient(${dir}deg, ${theme.page}, ${theme.gutter} 55%, ${theme.spine})`;
	const edge = fwd
		? "-1px 0 0 rgba(40,30,0,.22), -6px 0 14px rgba(40,30,0,.12)"
		: "1px 0 0 rgba(40,30,0,.22), 6px 0 14px rgba(40,30,0,.12)";

	return (
		<div
			ref={frame}
			className="relative min-h-0 grow overflow-hidden"
			style={{ background: theme.desk }}
		>
			<div style={{ position: "absolute", inset: 0 }}>
				{two ? (
					<>
						<div style={cover("left")}>{page(at, "left", leftWin)}</div>
						<div style={cover("right")}>{page(at + 1, "right")}</div>
						{spine}
					</>
				) : (
					<div style={cover("left")}>{page(at, "left", leftWin)}</div>
				)}
				{turn && (
					<>
						<div
							ref={under}
							style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
						>
							{two ? (
								<>
									<div style={cover("left")}>
										{page(fwd ? at + 2 : at - 2, "left")}
									</div>
									<div style={cover("right")}>
										{page(fwd ? at + 3 : at - 1, "right")}
									</div>
									{spine}
								</>
							) : (
								<div style={cover("left")}>
									{page(fwd ? at + 1 : at - 1, "left")}
								</div>
							)}
						</div>
						<div
							ref={cast}
							style={{
								position: "absolute",
								top: 0,
								width: 56,
								height: tall,
								pointerEvents: "none",
								transformOrigin: fwd ? "0 0" : "100% 0",
								background: `linear-gradient(${fwd ? 90 : 270}deg, rgba(40,30,0,.3), rgba(40,30,0,0))`,
							}}
						/>
						<div
							ref={flap}
							style={{
								position: "absolute",
								top: 0,
								height: tall,
								pointerEvents: "none",
								transformOrigin: fwd ? "100% 0" : "0 0",
								background: back(fwd ? 90 : 270),
								boxShadow: edge,
							}}
						/>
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
