import { useRouterState } from "@tanstack/react-router";
import { type RefObject, useLayoutEffect, useRef } from "react";

/**
 * Page motion without view-transition snapshots. The one page surface is animated
 * with transform and opacity only, so the compositor moves a single layer and
 * nothing is re-rasterised per frame. The curve is a real damped spring, solved
 * in closed form and sampled into keyframes, so the motion is physics, not a
 * bezier approximating it.
 */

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
function keyframes(from: Pose, spring: Spring) {
	const duration = settleTime(spring);
	const count = Math.max(2, Math.ceil(duration / FRAME));
	const frames: Keyframe[] = [];
	for (let i = 0; i < count; i++) {
		const last = i === count - 1;
		const p = last ? 1 : springAt(spring, (i / (count - 1)) * duration);
		const fade = Math.min(1, p / 0.4);
		frames.push({
			offset: i / (count - 1),
			transform: `translate(${mix(from.x, 0, p)}px, ${mix(from.y, 0, p)}px) scale(${mix(from.sx, 1, p)}, ${mix(from.sy, 1, p)})`,
			opacity: mix(from.opacity, 1, fade),
		});
	}
	return { frames, duration: duration * 1000 };
}

/** The card or row that was just pressed to open a note, and when. */
let origin: { rect: DOMRect; at: number } | null = null;

/** Remembers what was pressed so the page can open from it. */
export function watchPageOrigin() {
	document.addEventListener(
		"click",
		(event) => {
			const target = event.target;
			if (!(target instanceof Element)) return;
			const source = target.closest("a, button");
			if (
				!source?.hasAttribute("data-note-target") &&
				!source?.getAttribute("href")?.startsWith("/note/")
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

/** Phones push a screen in from the right and pop it back toward the right, the way the system does. */
function phoneMotion(from: string, to: string, page: HTMLElement): Motion {
	const width = page.getBoundingClientRect().width;
	const back =
		to === "/" || (from.startsWith("/note/") && !to.startsWith("/note/"));
	if (back)
		// The screen underneath arrives from a little to the left, as if it had been pushed back.
		return {
			from: { ...REST, x: -width * 0.24, opacity: 0.4 },
			spring: { response: 0.4, damping: 1 },
			origin: "center",
		};
	return {
		from: { ...REST, x: width * 0.42, opacity: 0 },
		spring: { response: 0.36, damping: 0.92 },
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
	const intoNote = to.startsWith("/note/");
	const outOfNote = from.startsWith("/note/");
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
	const pathname = useRouterState({ select: (s) => s.location.pathname });
	const previous = useRef<string | null>(null);
	const running = useRef<Animation | null>(null);

	useLayoutEffect(() => {
		const before = previous.current;
		previous.current = pathname;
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
