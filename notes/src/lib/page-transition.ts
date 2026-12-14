import { useRouter, useRouterState } from "@tanstack/react-router";
import { type RefObject, useEffect, useLayoutEffect, useRef } from "react";
import { isNotePath, itemIdOf } from "@/features/notebooks/item";

/**
 * Page motion without view-transition snapshots. The one page surface is animated
 * with transform and opacity only, so the compositor moves a single layer and
 * nothing is re-rasterised per frame. The curve is a real damped spring, solved
 * in closed form and sampled into keyframes, so the motion is physics, not a
 * bezier approximating it.
 */

/** The path on screen. While a route loads, `location` is already the next one; `resolvedLocation` only moves once it has committed. */
export const settledPath = (s: {
	location: { pathname: string };
	resolvedLocation?: { pathname: string };
}) => (s.resolvedLocation ?? s.location).pathname;

type Pose = { x: number; y: number; sx: number; sy: number; opacity: number };

const REST: Pose = { x: 0, y: 0, sx: 1, sy: 1, opacity: 1 };
const FRAME = 1 / 60;
/** Position is considered settled once the spring envelope falls below this. */
const SETTLE = 0.002;

type Spring = {
	/** Seconds for one undamped cycle: lower is snappier. */
	response: number;
	/** 1 is critically damped (no overshoot); below 1 overshoots a little. */
	damping: number;
};

/** Where a unit spring released at 0 is at time t, heading for 1. */
function springAt({ response, damping }: Spring, t: number) {
	const w = (2 * Math.PI) / response;
	if (damping >= 1) return 1 - Math.exp(-w * t) * (1 + w * t);
	const wd = w * Math.sqrt(1 - damping * damping);
	return (
		1 -
		Math.exp(-damping * w * t) *
			(Math.cos(wd * t) + ((damping * w) / wd) * Math.sin(wd * t))
	);
}

function settleTime({ response, damping }: Spring) {
	const w = (2 * Math.PI) / response;
	return Math.log(1 / SETTLE) / (Math.min(damping, 1) * w);
}

const mix = (from: number, to: number, p: number) => from + (to - from) * p;

/** Keyframes that carry `from` to rest. Opacity finishes early so scaled content is never seen stretched and faint at once. */
function keyframes(from: Pose, spring: Spring, to: Pose = REST) {
	const duration = settleTime(spring);
	const count = Math.max(2, Math.ceil(duration / FRAME));
	const frames: Keyframe[] = [];
	for (let i = 0; i < count; i++) {
		const last = i === count - 1;
		const p = last ? 1 : springAt(spring, (i / (count - 1)) * duration);
		const fade = Math.min(1, p / 0.4);
		frames.push({
			offset: i / (count - 1),
			transform: `translate(${mix(from.x, to.x, p)}px, ${mix(from.y, to.y, p)}px) scale(${mix(from.sx, to.sx, p)}, ${mix(from.sy, to.sy, p)})`,
			opacity: mix(from.opacity, to.opacity, fade),
		});
	}
	return { frames, duration: duration * 1000 };
}

type Snapshot = {
	node: HTMLElement;
	rect: DOMRect;
	frame: HTMLElement;
	scrolls: [number, number][];
};

/** A still copy of the screen on show, taken just before the route changes, so it can keep leaving or waiting underneath. */
function takeSnapshot(
	page: HTMLElement | null,
	library: HTMLElement | null | undefined,
): Snapshot | null {
	const shown = [page, library].find(
		(el) => el && el.getBoundingClientRect().width > 0,
	);
	const frame = shown?.parentElement;
	if (!shown || !frame) return null;
	const node = shown.cloneNode(true) as HTMLElement;
	const live = shown.querySelectorAll("*");
	const scrolls: [number, number][] = [];
	live.forEach((el, i) => {
		if (el.scrollTop > 0) scrolls.push([i, el.scrollTop]);
	});
	return { node, rect: shown.getBoundingClientRect(), frame, scrolls };
}

/** The card or row that was just pressed to open a note, and when. */
let origin: { rect: DOMRect; at: number } | null = null;

/** Remembers what was pressed so the page can open from it. */
export function watchPageOrigin(warm?: (noteId: string) => void) {
	// A finger going down is the earliest sign of a note about to open, so its body can start loading then.
	document.addEventListener(
		"pointerdown",
		(event) => {
			const source =
				event.target instanceof Element
					? event.target.closest("a, button")
					: null;
			const id =
				source?.getAttribute("data-note-target") ??
				itemIdOf(source?.getAttribute("href") ?? "");
			if (id) warm?.(id);
		},
		true,
	);
	document.addEventListener(
		"click",
		(event) => {
			const target = event.target;
			if (!(target instanceof Element)) return;
			const source = target.closest("a, button");
			if (!source) return;
			if (
				!source?.hasAttribute("data-note-target") &&
				!isNotePath(source.getAttribute("href") ?? "")
			)
				return;
			origin = { rect: source.getBoundingClientRect(), at: performance.now() };
		},
		true,
	);
}

/** The pose that puts the page over the pressed source: a card keeps its size, a sidebar row becomes a small tile. */
function poseFromOrigin(page: HTMLElement): Pose | null {
	const pressed = origin;
	origin = null;
	if (!pressed || performance.now() - pressed.at > 1000) return null;
	const box = page.getBoundingClientRect();
	const from = pressed.rect;
	if (!box.width || !box.height || !from.width || !from.height) return null;
	const inside =
		from.left >= box.left &&
		from.right <= box.right &&
		from.top >= box.top &&
		from.bottom <= box.bottom;
	const width = inside ? Math.min(from.width, box.width) : 40;
	const height = inside ? Math.min(from.height, box.height) : 40;
	return {
		x: Math.max(0, Math.min(from.left - box.left, box.width - width)),
		y: Math.max(0, Math.min(from.top - box.top, box.height - height)),
		sx: width / box.width,
		sy: height / box.height,
		opacity: 0,
	};
}

type Motion = { from: Pose; spring: Spring; origin: string };

/** Where each note was last opened from, so going back can start shrinking toward it before the list is back on screen. */
const openedFrom = new Map<string, { rect: DOMRect; page: string }>();
const noteIdOf = (path: string) => itemIdOf(path) ?? "";

/** The remembered row, but only when going back lands on the same screen the note was opened from. */
function backTarget(note: string, landing: string) {
	const known = openedFrom.get(noteIdOf(note));
	return known && known.page === landing ? known.rect : null;
}

/** Where a note grows from, or shrinks back to: the row or card it belongs to. */
function noteZoom(from: string, to: string) {
	if (isNotePath(to) && !isNotePath(from)) {
		const pressed = origin;
		origin = null;
		if (pressed && performance.now() - pressed.at < 1000) {
			openedFrom.set(noteIdOf(to), { rect: pressed.rect, page: from });
			return { enter: true, rect: pressed.rect };
		}
		return null;
	}
	if (isNotePath(from) && !isNotePath(to)) {
		const id = noteIdOf(from);
		const link = document.querySelector(
			`a[href="/${CSS.escape(id)}"], [data-note-target="${CSS.escape(id)}"]`,
		);
		const rect = link?.getBoundingClientRect();
		return { enter: false, rect: rect?.width ? rect : null };
	}
	return null;
}

/**
 * The page opens out of its row (or closes back into it): a uniform scale with the page cropped to the
 * row's shape, so the text is never stretched, and the crop opens down as it grows.
 */
function zoomFrames(
	rect: DOMRect | null,
	box: DOMRect,
	spring: Spring,
	enter: boolean,
) {
	const duration = settleTime(spring);
	const count = Math.max(2, Math.ceil(duration / FRAME));
	// Without a row to return to, the page just settles back a little and fades.
	const target =
		rect ??
		new DOMRect(
			box.left + box.width * 0.04,
			box.top + box.height * 0.04,
			box.width * 0.92,
			box.height * 0.92,
		);
	const scale = Math.min(1, target.width / box.width);
	const x = target.left - box.left;
	const y = target.top - box.top;
	const frames: Keyframe[] = [];
	for (let i = 0; i < count; i++) {
		const t = i / (count - 1);
		const spent = i === count - 1 ? 1 : springAt(spring, t * duration);
		const p = enter ? spent : 1 - spent; // 0 is the row, 1 is the full page
		const open = Math.min(1, Math.max(0, p));
		frames.push({
			offset: t,
			transform: `translate(${mix(x, 0, open)}px, ${mix(y, 0, open)}px) scale(${mix(scale, 1, open)})`,
			opacity: enter
				? Math.min(1, open / 0.3)
				: Math.min(1, Math.max(0, (open - 0.05) / 0.4)),
		});
	}
	return { frames, duration: duration * 1000 };
}

/** How far the screen underneath travels, as a share of the width. */
const UNDER = 0.3;
/** How dark the screen underneath gets once the other one fully covers it. */
const DIM = 0.16;

/** Opacity that follows the same spring as the slide, from `from` to `to`. */
function dimFrames(spring: Spring, from: number, to: number) {
	const duration = settleTime(spring);
	const count = Math.max(2, Math.ceil(duration / FRAME));
	const frames: Keyframe[] = [];
	for (let i = 0; i < count; i++) {
		const p =
			i === count - 1 ? 1 : springAt(spring, (i / (count - 1)) * duration);
		frames.push({ offset: i / (count - 1), opacity: mix(from, to, p) });
	}
	return frames;
}

/** Puts the leaving screen's copy in the frame, solid, above or below the arriving one. */
function mountSnapshot(snap: Snapshot, above: boolean, fill: string) {
	const { node, rect, frame, scrolls } = snap;
	const room = frame.getBoundingClientRect();
	node.setAttribute("aria-hidden", "true");
	node.setAttribute("inert", "");
	node.removeAttribute("id");
	Object.assign(node.style, {
		position: "absolute",
		left: `${rect.left - room.left}px`,
		top: `${rect.top - room.top}px`,
		width: `${rect.width}px`,
		height: `${rect.height}px`,
		margin: "0",
		pointerEvents: "none",
		zIndex: above ? "2" : "0",
		backgroundColor:
			getComputedStyle(node).backgroundColor === "rgba(0, 0, 0, 0)" ? fill : "",
		transformOrigin: "center",
	});
	node.classList.remove("max-md:hidden");
	node.style.display = "flex";
	frame.appendChild(node);
	const all = node.querySelectorAll("*");
	for (const [i, top] of scrolls) if (all[i]) all[i].scrollTop = top;
}

type Early = { settle: () => void; abort: () => void };

/**
 * Answers a tap on a note at once: a blank page grows out of the row while the real note is still
 * loading underneath, then fades away to show it. The wait for the note hides inside the motion.
 */
function startEarlyZoom(
	snap: Snapshot,
	rect: DOMRect,
	onDone: () => void,
): Early {
	const { frame, rect: box } = snap;
	const fill = getComputedStyle(frame).backgroundColor;
	const spring: Spring = { response: 0.3, damping: 1 };
	frame.setAttribute("data-sliding", "");
	mountSnapshot(snap, false, fill);
	const room = frame.getBoundingClientRect();
	const veil = document.createElement("div");
	Object.assign(veil.style, {
		position: "absolute",
		inset: "0",
		zIndex: "1",
		background: "#000",
		opacity: "0",
	});
	const paper = document.createElement("div");
	paper.className = "bg-paper";
	Object.assign(paper.style, {
		position: "absolute",
		left: `${box.left - room.left}px`,
		top: `${box.top - room.top}px`,
		width: `${box.width}px`,
		height: `${box.height}px`,
		zIndex: "2",
		pointerEvents: "none",
		transformOrigin: "top left",
		willChange: "transform, opacity",
	});
	frame.append(veil, paper);
	const dim = veil.animate(dimFrames(spring, 0, DIM), {
		duration: settleTime(spring) * 1000,
		easing: "linear",
	});
	const grow = zoomFrames(rect, box, spring, true);
	const opening = paper.animate(grow.frames, {
		duration: grow.duration,
		easing: "linear",
	});
	let moved = false;
	let loaded = false;
	let over = false;
	const clear = () => {
		over = true;
		clearTimeout(guard);
		dim.cancel();
		snap.node.remove();
		veil.remove();
		frame.removeAttribute("data-sliding");
		onDone();
	};
	const finish = () => {
		if (over || !moved || !loaded) return;
		clear();
		paper.animate([{ opacity: 1 }, { opacity: 0 }], {
			duration: 160,
			easing: "ease-out",
			fill: "forwards",
		}).onfinish = () => paper.remove();
	};
	// If the note never arrives, the window is given back rather than left covered.
	const guard = setTimeout(() => {
		if (over) return;
		clear();
		paper.remove();
	}, 4000);
	opening.onfinish = () => {
		moved = true;
		finish();
	};
	return {
		settle: () => {
			loaded = true;
			finish();
		},
		abort: () => {
			if (over) return;
			clear();
			paper.remove();
		},
	};
}

/**
 * Going back starts the moment it is asked for: the note shrinks toward where it was opened from
 * while the screen it returns to is still being made, and that screen fades in underneath.
 */
function startEarlyBack(
	snap: Snapshot,
	rect: DOMRect | null,
	onDone: () => void,
): Early {
	const { frame } = snap;
	const fill = getComputedStyle(frame).backgroundColor;
	const spring: Spring = { response: 0.3, damping: 1 };
	frame.setAttribute("data-sliding", "");
	mountSnapshot(snap, true, fill);
	const length = settleTime(spring) * 1000;
	// The note's copy is above everything; a plain cover keeps the live note from showing through as it shrinks.
	const cover = document.createElement("div");
	Object.assign(cover.style, {
		position: "absolute",
		inset: "0",
		zIndex: "0",
		background: fill,
	});
	const veil = document.createElement("div");
	Object.assign(veil.style, {
		position: "absolute",
		inset: "0",
		zIndex: "1",
		background: "#000",
		opacity: "0",
	});
	frame.append(cover, veil);
	snap.node.style.transformOrigin = "top left";
	snap.node.style.willChange = "transform, opacity";
	const dim = veil.animate(dimFrames(spring, DIM, 0), {
		duration: length,
		easing: "linear",
	});
	const shrink = zoomFrames(rect, snap.rect, spring, false);
	const leaving = snap.node.animate(shrink.frames, {
		duration: shrink.duration,
		easing: "linear",
	});
	let moved = false;
	let loaded = false;
	let over = false;
	const clear = () => {
		if (over) return;
		over = true;
		clearTimeout(guard);
		dim.cancel();
		leaving.cancel();
		snap.node.remove();
		cover.remove();
		veil.remove();
		frame.removeAttribute("data-sliding");
		onDone();
	};
	const guard = setTimeout(clear, 4000);
	const finish = () => {
		if (moved && loaded) clear();
	};
	leaving.onfinish = () => {
		moved = true;
		finish();
	};
	return {
		settle: () => {
			if (over) return;
			loaded = true;
			// What it returns to is there now: bring it up from behind the cover.
			cover.animate([{ opacity: 1 }, { opacity: 0 }], {
				duration: 150,
				easing: "ease-out",
				fill: "forwards",
			});
			finish();
		},
		abort: clear,
	};
}

/** Phones push a screen in from the right and pop it back toward the right, the way the system does. */
function phoneMotion(from: string, to: string, page: HTMLElement): Motion {
	const width = page.getBoundingClientRect().width;
	const back = to === "/" || (isNotePath(from) && !isNotePath(to));
	if (back)
		// The screen underneath arrives from a little to the left, as if it had been pushed back.
		return {
			from: { ...REST, x: -width * 0.24, opacity: 0.4 },
			spring: { response: 0.4, damping: 1 },
			origin: "center",
		};
	return {
		from: { ...REST, x: width * 0.42, opacity: 0 },
		spring: { response: 0.32, damping: 1 },
		origin: "center",
	};
}

function motionFor(from: string, to: string, page: HTMLElement): Motion | null {
	if (from === to) return null;
	if (window.matchMedia("(max-width: 767px)").matches)
		return phoneMotion(from, to, page);
	if (from.startsWith("/settings/") || to.startsWith("/settings/"))
		return {
			from: { ...REST, opacity: 0 },
			spring: { response: 0.2, damping: 1 },
			origin: "center",
		};
	const intoNote = isNotePath(to);
	const outOfNote = isNotePath(from);
	if (intoNote && outOfNote) return null;
	if (intoNote) {
		const opened = poseFromOrigin(page) ?? {
			...REST,
			sx: 0.96,
			sy: 0.96,
			opacity: 0,
		};
		return {
			from: opened,
			spring: { response: 0.42, damping: 0.84 },
			origin: "top left",
		};
	}
	if (outOfNote)
		// The page underneath comes forward as the note leaves, which reads as depth.
		return {
			from: { ...REST, sx: 0.97, sy: 0.97, opacity: 0.55 },
			spring: { response: 0.38, damping: 1 },
			origin: "center",
		};
	return {
		from: { ...REST, y: 5, opacity: 0 },
		spring: { response: 0.25, damping: 1 },
		origin: "center",
	};
}

/**
 * Animates the page surface whenever the route changes section. Runs before paint,
 * so the final page is never seen first. On a phone the page and the library take
 * turns filling the screen; when the page is the one hidden, the library moves instead.
 */
export function usePageMotion(
	page: RefObject<HTMLElement | null>,
	library?: RefObject<HTMLElement | null>,
) {
	// The committed location, not the one being navigated to: the animation starts when the new screen is really there.
	const pathname = useRouterState({ select: settledPath });
	const router = useRouter();
	const previous = useRef<string | null>(null);
	const running = useRef<Animation | null>(null);
	const snapshot = useRef<Snapshot | null>(null);
	const cleanup = useRef<(() => void) | null>(null);
	const early = useRef<Early | null>(null);

	useEffect(
		() =>
			router.subscribe(
				"onBeforeLoad",
				({ fromLocation, toLocation, pathChanged }) => {
					early.current?.abort();
					early.current = null;
					if (toLocation.pathname.startsWith("/books")) {
						snapshot.current = null;
						return;
					}
					const phone = window.matchMedia("(max-width: 767px)").matches;
					snapshot.current = phone
						? takeSnapshot(page.current, library?.current)
						: null;
					if (
						!phone ||
						!pathChanged ||
						!fromLocation ||
						!snapshot.current ||
						window.matchMedia("(prefers-reduced-motion: reduce)").matches
					)
						return;
					const zoom = noteZoom(fromLocation.pathname, toLocation.pathname);
					const snap = snapshot.current;
					const done = () => {
						if (early.current === started) early.current = null;
					};
					let started: Early;
					if (zoom?.enter && zoom.rect) {
						started = startEarlyZoom(snap, zoom.rect, done);
					} else if (
						isNotePath(fromLocation.pathname) &&
						!isNotePath(toLocation.pathname)
					) {
						started = startEarlyBack(
							snap,
							backTarget(fromLocation.pathname, toLocation.pathname),
							done,
						);
					} else return;
					snapshot.current = null;
					early.current = started;
				},
			),
		[router, page, library],
	);

	useLayoutEffect(() => {
		const before = previous.current;
		previous.current = pathname;
		if (early.current) {
			// The page already answered the tap; now that the note is here, it can be shown.
			early.current.settle();
			return;
		}
		const shown = (el: HTMLElement | null | undefined) =>
			el ? el.getBoundingClientRect().width > 0 : false;
		const surface = shown(page.current) ? page.current : library?.current;
		if (
			before === null ||
			!surface ||
			!shown(surface) ||
			window.matchMedia("(prefers-reduced-motion: reduce)").matches
		)
			return;
		running.current?.cancel();
		cleanup.current?.();
		if (pathname.startsWith("/books")) {
			snapshot.current = null;
			if (before === pathname) return;
			const content = surface.querySelector("[data-books-page]") ?? surface;
			const animation = content.animate([{ opacity: 0.92 }, { opacity: 1 }], {
				duration: 120,
				easing: "ease-out",
			});
			running.current = animation;
			animation.onfinish = animation.oncancel = () => {
				if (running.current === animation) running.current = null;
			};
			return;
		}
		const snap = snapshot.current;
		snapshot.current = null;
		if (
			snap &&
			before !== pathname &&
			window.matchMedia("(max-width: 767px)").matches
		) {
			const width = surface.getBoundingClientRect().width;
			const back =
				pathname === "/" || (isNotePath(before) && !isNotePath(pathname));
			const fill = getComputedStyle(snap.frame).backgroundColor;
			snap.frame.setAttribute("data-sliding", "");
			mountSnapshot(snap, back, fill);
			const zoom = noteZoom(before, pathname);
			const spring: Spring = zoom
				? { response: 0.3, damping: 1 }
				: { response: 0.32, damping: 1 };
			const box = surface.getBoundingClientRect();
			const still = (duration: number) => ({
				frames: [{ transform: "none" }, { transform: "none" }] as Keyframe[],
				duration,
			});
			const shade =
				"-1px 0 0 rgb(0 0 0 / 0.05), -14px 0 36px -4px rgb(0 0 0 / 0.2)";
			const undo: Pose = { ...REST, x: -width * UNDER };
			const length = settleTime(spring) * 1000;
			const incoming = zoom?.enter
				? zoomFrames(zoom.rect, box, spring, true)
				: zoom
					? still(length)
					: back
						? keyframes(undo, spring)
						: keyframes({ ...REST, x: width }, spring);
			const outgoing = zoom
				? zoom.enter
					? still(length)
					: zoomFrames(zoom.rect, box, spring, false)
				: back
					? keyframes(REST, spring, { ...REST, x: width })
					: keyframes(REST, spring, undo);
			const paint = surface.style.backgroundColor;
			const position = surface.style.position;
			if (getComputedStyle(surface).backgroundColor === "rgba(0, 0, 0, 0)")
				surface.style.backgroundColor = fill;
			surface.style.position = "relative";
			surface.style.zIndex = back ? "0" : "2";
			const veil = document.createElement("div");
			Object.assign(veil.style, {
				position: "absolute",
				inset: "0",
				zIndex: "1",
				background: "#000",
				pointerEvents: "none",
				opacity: "0",
			});
			snap.frame.appendChild(veil);
			const c = veil.animate(
				back ? dimFrames(spring, DIM, 0) : dimFrames(spring, 0, DIM),
				{
					duration: incoming.duration,
					easing: "linear",
				},
			);
			const origin = zoom ? "top left" : "center";
			// Each layer gets its own GPU surface before the first frame, so moving it never repaints the page.
			surface.style.willChange = "transform, opacity";
			snap.node.style.willChange = "transform, opacity";
			surface.style.transformOrigin = origin;
			snap.node.style.transformOrigin = origin;
			if (!zoom) {
				snap.node.style.boxShadow = back ? shade : "";
				if (!back) surface.style.boxShadow = shade;
			}
			const a = surface.animate(incoming.frames, {
				duration: incoming.duration,
				easing: "linear",
			});
			const b = snap.node.animate(outgoing.frames, {
				duration: outgoing.duration,
				easing: "linear",
			});
			running.current = a;
			const done = () => {
				if (cleanup.current !== done) return;
				cleanup.current = null;
				snap.node.remove();
				veil.remove();
				snap.frame.removeAttribute("data-sliding");
				Object.assign(surface.style, {
					backgroundColor: paint,
					position,
					zIndex: "",
					boxShadow: "",
					willChange: "",
				});
				a.cancel();
				b.cancel();
				c.cancel();
				if (running.current === a) running.current = null;
			};
			cleanup.current = done;
			a.onfinish = done;
			a.oncancel = () => cleanup.current === done && done();
			return;
		}
		const motion = motionFor(before, pathname, surface);
		if (!motion) return;
		const { frames, duration } = keyframes(motion.from, motion.spring);
		surface.style.transformOrigin = motion.origin;
		const animation = surface.animate(frames, { duration, easing: "linear" });
		running.current = animation;
		animation.onfinish = animation.oncancel = () => {
			if (running.current === animation) running.current = null;
		};
	}, [pathname, page, library]);
}
