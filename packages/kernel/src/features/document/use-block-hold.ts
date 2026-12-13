import type { LexicalEditor } from "lexical";
import { useEffect, useEffectEvent } from "react";

type Point = { clientX: number; clientY: number };
type Props = {
	editor: LexicalEditor;
	onStart: (block: HTMLElement, point: Point) => void;
	onMove: (point: Point) => void;
	onDrop: (cancelled: boolean) => void;
};

/** Hold to move a mobile block; movement before the hold keeps ordinary scrolling. */
export function useBlockHold({ editor, onStart, onMove, onDrop }: Props) {
	const start = useEffectEvent(onStart);
	const move = useEffectEvent(onMove);
	const drop = useEffectEvent(onDrop);
	useEffect(() => {
		const root = editor.getRootElement();
		if (!root) return;
		let hold: {
			block: HTMLElement;
			point: Point;
			timer: ReturnType<typeof setTimeout>;
			armed: boolean;
			moving: boolean;
		} | null = null;
		let suppressClickUntil = 0;
		const stop = (cancelled: boolean) => {
			if (!hold) return;
			clearTimeout(hold.timer);
			hold.block.removeAttribute("data-block-held");
			root.removeAttribute("data-block-hold-dragging");
			if (hold.armed) drop(cancelled || !hold.moving);
			if (hold.moving) suppressClickUntil = Date.now() + 300;
			hold = null;
		};
		const begin = (target: EventTarget | null, point: Point) => {
			stop(true);
			if (
				!matchMedia("(max-width: 767px), (pointer: coarse)").matches ||
				!(target instanceof Element) ||
				target.closest("button,a,input,textarea,select,[role=button]")
			)
				return;
			const block = target.closest<HTMLElement>("[contenteditable=true] > *");
			if (
				!block ||
				block.parentElement !== root ||
				block === root.firstElementChild
			)
				return;
			const chosen = block;
			hold = {
				block: chosen,
				point,
				armed: false,
				moving: false,
				timer: setTimeout(() => {
					if (!hold) return;
					hold.armed = true;
					chosen.setAttribute("data-block-held", "");
					start(chosen, point);
				}, 450),
			};
		};
		const track = (event: Event, point: Point) => {
			if (!hold) return;
			const distance = Math.hypot(
				point.clientX - hold.point.clientX,
				point.clientY - hold.point.clientY,
			);
			if (!hold.armed) {
				if (distance > 8) stop(true);
				return;
			}
			if (event.cancelable) event.preventDefault();
			if (distance > 5) {
				hold.moving = true;
				root.setAttribute("data-block-hold-dragging", "");
				move(point);
			}
		};
		const touchStart = (event: TouchEvent) => {
			if (event.touches.length !== 1) {
				stop(true);
				return;
			}
			begin(event.target, event.touches[0]);
		};
		const touchMove = (event: TouchEvent) => {
			if (event.touches.length === 1) track(event, event.touches[0]);
			else stop(true);
		};
		const mouseStart = (event: MouseEvent) => {
			if (event.button === 0 && !matchMedia("(pointer: coarse)").matches)
				begin(event.target, event);
		};
		const mouseMove = (event: MouseEvent) => track(event, event);
		const finish = () => stop(false);
		const cancel = () => stop(true);
		const context = (event: Event) => {
			if (hold?.armed) event.preventDefault();
		};
		const click = (event: Event) => {
			if (Date.now() < suppressClickUntil) {
				event.preventDefault();
				event.stopPropagation();
			}
		};
		root.addEventListener("touchstart", touchStart, { passive: true });
		root.addEventListener("touchmove", touchMove, { passive: false });
		root.addEventListener("touchend", finish);
		root.addEventListener("touchcancel", cancel);
		root.addEventListener("mousedown", mouseStart);
		document.addEventListener("mousemove", mouseMove);
		document.addEventListener("mouseup", finish);
		root.addEventListener("contextmenu", context);
		root.addEventListener("click", click, true);
		return () => {
			stop(true);
			root.removeEventListener("touchstart", touchStart);
			root.removeEventListener("touchmove", touchMove);
			root.removeEventListener("touchend", finish);
			root.removeEventListener("touchcancel", cancel);
			root.removeEventListener("mousedown", mouseStart);
			document.removeEventListener("mousemove", mouseMove);
			document.removeEventListener("mouseup", finish);
			root.removeEventListener("contextmenu", context);
			root.removeEventListener("click", click, true);
		};
	}, [editor]);
}
