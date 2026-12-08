import {
	memo,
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

const clamp = (n: number, lo: number, hi: number) =>
	Math.min(hi, Math.max(lo, n));
const SPREAD_FROM = 900;
/**
 * The page turns the way paper does: it lifts at the outer edge and rolls over a cylinder,
 * the roll travelling toward the spine. The roll is cut into strips that each lean DELTA
 * degrees further than the one before, so half a turn is spread across them.
 */
const ROLL = 8;
const DELTA = 180 / ROLL;
const roll = (pw: number) => clamp(pw * 0.06, 26, 54);
const SERIF = "Newsreader, 'New York', 'Iowan Old Style', Georgia, serif";

type Side = "left" | "right";

/** Where each block sits once the whole chapter is laid out in page-wide columns. */
type Flow = { start: number[]; end: number[]; top: number[]; pages: number };
const EMPTY: Flow = { start: [], end: [], top: [], pages: 1 };

/** The same flow of text, one page wide per column, drawn invisibly so it can be measured. */
const Measure = memo(function Measure({
	blocks,
	look,
	theme,
	cw,
	ch,
	box,
}: {
	blocks: Block[];
	look: ReaderLook;
	theme: Theme;
	cw: number;
	ch: number;
	box: React.RefObject<HTMLDivElement | null>;
}) {
	return (
		<div
			ref={box}
			aria-hidden
			style={{
				...typeStyle(look, theme.ink),
				position: "absolute",
				left: 0,
				top: 0,
				width: cw,
				height: ch,
				overflow: "hidden",
				visibility: "hidden",
				pointerEvents: "none",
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
	);
});

/**
 * One printed page. Only the blocks that touch page `n` are laid out, started at the
 * height they had in the whole chapter, so every page costs a few paragraphs, not the
 * chapter, and its text falls exactly where the full flow puts it.
 */
const Page = memo(function Page({
	blocks,
	flow,
	n,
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
}: {
	blocks: Block[];
	flow: Flow;
	n: number;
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
}) {
	const win = useRef<HTMLDivElement>(null);
	const real = n >= 0 && n < flow.pages;
	let first = -1;
	let last = -1;
	if (real) {
		for (let i = 0; i < blocks.length; i++) {
			if (first < 0 && (flow.end[i] ?? -1) >= n) first = i;
			if ((flow.start[i] ?? Number.POSITIVE_INFINITY) <= n) last = i;
		}
	}
	const shown =
		first >= 0 && last >= first ? blocks.slice(first, last + 1) : [];
	const lead = first >= 0 ? (flow.start[first] ?? n) : n;
	// biome-ignore lint/correctness/useExhaustiveDependencies: reposition after every layout change
	useLayoutEffect(() => {
		if (win.current) win.current.scrollLeft = Math.max(0, n - lead) * cw;
	});
	const edge = (pw - cw) / 2;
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
				{shown.map((block, i) => {
					const view = (
						// biome-ignore lint/suspicious/noArrayIndexKey: blocks are positional
						<BlockView
							key={first + i}
							block={block}
							index={first + i}
							padded={false}
						/>
					);
					const y = flow.top[first] ?? 0;
					return i === 0 && y > 0 ? (
						<div
							key={first + i}
							className="[&>*]:mt-0!"
							style={{ paddingTop: y }}
						>
							{view}
						</div>
					) : (
						view
					);
				})}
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
});

type Turn = { dir: -1 | 1; drag: boolean };

/**
 * Page flip: a two page spread on wide windows, one page on narrow ones, and a leaf that
 * hinges on the spine in perspective. It follows a finger or the pointer, and lets go with
 * the speed it was thrown at. Where you are is a block and a ratio, never a page number.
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
	const meas = useRef<HTMLDivElement>(null);
	const leaf = useRef<HTMLDivElement>(null);
	const cast = useRef<HTMLDivElement>(null);
	const unit = useRef<(HTMLDivElement | null)[]>([]);
	const holdFront = useRef<(HTMLDivElement | null)[]>([]);
	const holdBack = useRef<(HTMLDivElement | null)[]>([]);
	const anchor = useRef<Place>(start);
	const [size, setSize] = useState({ w: 0, h: 0 });
	const [flow, setFlow] = useState<Flow>(EMPTY);
	const [cur, setCur] = useState<number | null>(null);
	const [turn, setTurn] = useState<Turn | null>(null);
	const total = flow.pages;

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

	// After any change of look or window: measure the chapter once, then return to the same place.
	// biome-ignore lint/correctness/useExhaustiveDependencies: these are the layout inputs
	useLayoutEffect(() => {
		const box = meas.current;
		if (!box || size.w === 0) return;
		const origin = box.getBoundingClientRect();
		const next: Flow = {
			start: [],
			end: [],
			top: [],
			pages: Math.max(1, Math.ceil(box.scrollWidth / cw)),
		};
		for (const item of box.querySelectorAll<HTMLElement>("[data-b]")) {
			const i = Number(item.dataset.b);
			const rects = item.getClientRects();
			const a = rects[0];
			const z = rects[rects.length - 1];
			if (!a || !z) continue;
			next.start[i] = Math.floor((a.left - origin.left + 1) / cw);
			next.end[i] = Math.floor((z.left - origin.left + 1) / cw);
			next.top[i] = Math.max(0, Math.round(a.top - origin.top));
		}
		setFlow(next);
		const known = next.start[anchor.current.block];
		let page =
			known !== undefined
				? known
				: Math.floor(anchor.current.ratio * next.pages);
		page = Math.min(Math.max(page, 0), next.pages - 1);
		setCur(page - (two ? page % 2 : 0));
	}, [size.w, size.h, cw, ch, two, look.size, look.spacing, look.font, blocks]);

	// Tell the book where the reader is, once the page has settled.
	useEffect(() => {
		if (cur === null || turn) return;
		let block = Math.max(0, flow.start.length - 1);
		for (let i = 0; i < flow.start.length; i++) {
			if ((flow.start[i] ?? 0) >= cur) {
				block = i;
				break;
			}
		}
		const place = { block, ratio: total > 1 ? cur / (total - 1) : 0 };
		anchor.current = place;
		onPlace(place, cur + step >= total);
	}, [cur, turn, flow, total, step, onPlace]);

	// The leaf. `f` is how far it has turned, 0 flat, 1 over. Only transform and opacity
	// ever change, and only on layers of their own, so a frame costs almost nothing.
	const turnRef = useRef<Turn | null>(null);
	turnRef.current = turn;
	const p = useRef(0);
	const raf = useRef(0);
	const apply = useCallback(
		(value: number) => {
			p.current = value;
			const t = turnRef.current;
			if (!t) return;
			const f = !two && t.dir === -1 ? 1 - value : value;
			const chain = two ? t.dir === 1 : true;
			const band = Math.PI * roll(pw);
			const wr = band / ROLL;
			// Distance from the hinge to the fold: the whole page at first, then none, then past it.
			const fold = pw - f * (pw + band);
			const span = (k: number): [number, number] => {
				if (k === 0) return [0, clamp(fold, 0, pw)];
				if (k <= ROLL)
					return [
						clamp(fold + (k - 1) * wr, 0, pw),
						clamp(fold + k * wr, 0, pw),
					];
				return [clamp(fold + band, 0, pw), pw];
			};
			let before = 0;
			for (let k = 0; k <= ROLL + 1; k++) {
				const [lo, hi] = span(k);
				const len = hi - lo;
				const x0 = chain ? lo : pw - hi;
				const el = unit.current[k];
				if (el) {
					el.style.width = `${len + (len > 0 ? 0.6 : 0)}px`;
					el.style.left = `${k === 0 ? (chain ? 0 : pw - len) : chain ? before : -len}px`;
				}
				const fr = holdFront.current[k];
				if (fr) fr.style.left = `${-x0}px`;
				const bk = holdBack.current[k];
				if (bk) bk.style.left = `${-(pw - (x0 + len))}px`;
				before = len;
			}
			if (leaf.current) {
				const lift = 10 * Math.sin(Math.PI * f);
				leaf.current.style.transform = `rotateY(${chain ? -lift : lift}deg)`;
			}
			const c = cast.current;
			if (c) {
				const at2 = fold + 0.85 * roll(pw);
				c.style.left = `${chain ? at2 : pw - at2 - 170}px`;
				c.style.opacity = String(
					clamp(f * 10, 0, 1) * clamp((1 - f) * 5, 0, 1) * 0.6,
				);
			}
		},
		[two, pw],
	);
	const settle = useCallback(
		(to: 0 | 1, from: number, ms: number) => {
			cancelAnimationFrame(raf.current);
			const reduced = window.matchMedia(
				"(prefers-reduced-motion: reduce)",
			).matches;
			const span = reduced ? 1 : ms;
			const t0 = performance.now();
			const ease = (t: number) => 1 - (1 - t) ** 3;
			const run = (now: number) => {
				const t = clamp((now - t0) / span, 0, 1);
				apply(from + (to - from) * ease(t));
				if (t < 1) {
					raf.current = requestAnimationFrame(run);
					return;
				}
				const t2 = turnRef.current;
				if (to === 1 && t2) setCur((c) => (c === null ? c : c + t2.dir * step));
				setTurn(null);
			};
			raf.current = requestAnimationFrame(run);
		},
		[apply, step],
	);
	// biome-ignore lint/correctness/useExhaustiveDependencies: runs when a turn begins
	useLayoutEffect(() => {
		if (!turn) return;
		apply(p.current);
		if (!turn.drag) {
			// Let the leaf be built and painted first, so the slow frame is before the motion.
			const first = requestAnimationFrame(() => {
				raf.current = requestAnimationFrame(() =>
					settle(1, 0, two ? 760 : 480),
				);
			});
			return () => {
				cancelAnimationFrame(first);
				cancelAnimationFrame(raf.current);
			};
		}
		return () => cancelAnimationFrame(raf.current);
	}, [turn]);

	const go = useCallback(
		(dir: -1 | 1) => {
			if (turn || cur === null) return;
			const target = cur + dir * step;
			if (target < 0 || target >= total) {
				onEdge(dir);
				return;
			}
			p.current = 0;
			setTurn({ dir, drag: false });
		},
		[cur, onEdge, step, total, turn],
	);

	// Dragging the page: the leaf follows the pointer, and lets go with the speed it was thrown.
	const grab = useRef<{
		dir: -1 | 1;
		x: number;
		t: number;
		lastX: number;
		lastT: number;
		active: boolean;
	} | null>(null);
	const onDown = (dir: -1 | 1) => (e: React.PointerEvent) => {
		if (turn) return;
		grab.current = {
			dir,
			x: e.clientX,
			t: e.timeStamp,
			lastX: e.clientX,
			lastT: e.timeStamp,
			active: false,
		};
		e.currentTarget.setPointerCapture(e.pointerId);
	};
	const onMove = (e: React.PointerEvent) => {
		const g = grab.current;
		if (!g || cur === null) return;
		const dx = e.clientX - g.x;
		const toward = g.dir === 1 ? -dx : dx;
		if (!g.active) {
			if (toward < 8) return;
			const target = cur + g.dir * step;
			if (target < 0 || target >= total) return;
			g.active = true;
			p.current = 0;
			setTurn({ dir: g.dir, drag: true });
			return;
		}
		const reach = two ? pw * 1.4 : pw * 0.95;
		apply(clamp(toward / reach, 0, 1));
		g.lastX = e.clientX;
		g.lastT = e.timeStamp;
	};
	const onUp = (e: React.PointerEvent) => {
		const g = grab.current;
		grab.current = null;
		if (!g?.active) return;
		const speed =
			((e.clientX - g.lastX) / Math.max(1, e.timeStamp - g.lastT)) *
			(g.dir === 1 ? -1 : 1);
		const commit = p.current > 0.35 || speed > 0.5;
		const to = speed < -0.5 ? 0 : commit ? 1 : 0;
		settle(to, p.current, 380);
	};
	const swallowClick = useRef(false);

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

	const page = (n: number, side: Side) => (
		<Page
			blocks={blocks}
			flow={flow}
			n={n}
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
	// The turning leaf sits on the right cover going forward and on the left going back; its
	// hinge is the spine. In one page mode the hinge is the left edge.
	const chainRight = two ? !!fwd : true;
	const frontPage = turn
		? two
			? page(fwd ? at + 1 : at, fwd ? "right" : "left")
			: page(fwd ? at : at - 1, "left")
		: null;
	const backPage = turn
		? two
			? page(fwd ? at + 2 : at - 1, fwd ? "left" : "right")
			: page(-1, "right")
		: null;
	const ink = "rgb(40,30,0)";
	const last = ROLL + 1;
	/** Unit 0 is the page still flat, 1 to ROLL the strips of the roll, then the part laid back over. */
	const unitAt = (k: number): React.ReactNode => {
		const angle = k === 0 ? 0 : k > ROLL ? 180 : (k - 0.5) * DELTA;
		const rad = (angle * Math.PI) / 180;
		const sheen = 0.5 * Math.exp(-(((angle - 100) / 30) ** 2));
		const showFront = k === 0 || (k <= ROLL && angle < 90);
		const showBack = k > ROLL || (k > 0 && angle >= 90);
		const layer = (shadow: number, light: number) => (
			<>
				<div
					style={{
						position: "absolute",
						inset: 0,
						background: ink,
						opacity: shadow,
						pointerEvents: "none",
					}}
				/>
				<div
					style={{
						position: "absolute",
						inset: 0,
						background: "#fff",
						opacity: light,
						pointerEvents: "none",
					}}
				/>
			</>
		);
		const holder = (
			list: typeof holdFront,
			node: React.ReactNode,
		): React.ReactNode => (
			<div
				ref={(el) => {
					list.current[k] = el;
				}}
				style={{ position: "absolute", top: 0, left: 0, width: pw, height: h }}
			>
				{node}
			</div>
		);
		return (
			<div
				key={k}
				ref={(el) => {
					unit.current[k] = el;
				}}
				style={{
					position: "absolute",
					top: 0,
					left: 0,
					width: 0,
					height: h,
					transformStyle: "preserve-3d",
					transformOrigin: chainRight ? "0 50%" : "100% 50%",
					transform:
						k >= 1 && k <= ROLL
							? `rotateY(${chainRight ? -DELTA : DELTA}deg)`
							: undefined,
				}}
			>
				{showFront && (
					<div style={{ ...face, overflow: "hidden" }}>
						{holder(holdFront, frontPage)}
						{layer(0.6 * (1 - Math.cos(rad)) * 0.5, sheen)}
					</div>
				)}
				{showBack && (
					<div
						style={{
							...face,
							overflow: "hidden",
							transform: "rotateY(180deg)",
						}}
					>
						{holder(holdBack, backPage)}
						{layer(0.6 * (1 + Math.cos(rad)) * 0.5, sheen)}
					</div>
				)}
				{k < last && unitAt(k + 1)}
			</div>
		);
	};
	const leafSide: Side = two && !fwd ? "left" : two ? "right" : "left";
	const castSide: Side = two ? (fwd ? "right" : "left") : "left";

	return (
		<div
			ref={frame}
			className="relative min-h-0 grow overflow-hidden"
			style={{ background: theme.desk }}
		>
			<Measure
				box={meas}
				blocks={blocks}
				look={look}
				theme={theme}
				cw={cw}
				ch={ch}
			/>
			<div
				style={{
					position: "absolute",
					inset: 0,
					perspective: 7000,
					perspectiveOrigin: two ? "50% 50%" : "0% 50%",
				}}
			>
				{two ? (
					<>
						<div style={cover("left")}>
							{page(turn && !fwd ? at - 2 : at, "left")}
						</div>
						<div style={cover("right")}>
							{page(turn && fwd ? at + 3 : at + 1, "right")}
						</div>
						{spine}
					</>
				) : (
					<div style={cover("left")}>
						{page(turn && fwd ? at + 1 : at, "left")}
					</div>
				)}
				{turn && (
					<>
						<div
							style={{
								...cover(castSide),
								overflow: "hidden",
								pointerEvents: "none",
							}}
						>
							<div
								ref={cast}
								style={{
									position: "absolute",
									top: 0,
									width: 170,
									height: h,
									opacity: 0,
									background: `linear-gradient(${chainRight ? 90 : 270}deg, rgba(40,30,0,0.5), rgba(40,30,0,0))`,
								}}
							/>
						</div>
						<div
							ref={leaf}
							style={{
								...cover(leafSide),
								transformStyle: "preserve-3d",
								transformOrigin: chainRight ? "0 50%" : "100% 50%",
								willChange: "transform",
							}}
						>
							{unitAt(0)}
						</div>
					</>
				)}
			</div>
			<button
				type="button"
				aria-label="Previous page"
				className="absolute inset-y-0 start-0 w-[18%] cursor-w-resize touch-none"
				onPointerDown={onDown(-1)}
				onPointerMove={onMove}
				onPointerUp={(e) => {
					swallowClick.current = !!grab.current?.active;
					onUp(e);
				}}
				onClick={() => {
					if (swallowClick.current) swallowClick.current = false;
					else go(-1);
				}}
			/>
			<button
				type="button"
				aria-label="Next page"
				className="absolute inset-y-0 end-0 w-[18%] cursor-e-resize touch-none"
				onPointerDown={onDown(1)}
				onPointerMove={onMove}
				onPointerUp={(e) => {
					swallowClick.current = !!grab.current?.active;
					onUp(e);
				}}
				onClick={() => {
					if (swallowClick.current) swallowClick.current = false;
					else go(1);
				}}
			/>
		</div>
	);
}
