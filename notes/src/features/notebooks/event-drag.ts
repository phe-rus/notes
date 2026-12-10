import type { PointerEvent as ReactPointerEvent } from "react";

export type DropAt = {
	day: number;
	/** The time it lands on; left out when only the day changes. */
	time?: string;
	/** What the ghost says while it hovers here, "Fri 11 Dec, 2:30 PM". */
	caption: string;
	/** The thing to light up, if any. */
	el?: Element | null;
};

/**
 * Drag an event by its pill or block: after a few pixels a ghost follows the pointer
 * and says where it would land; letting go there calls `drop`. A plain click still
 * opens the note, because the click that follows a drag is swallowed.
 */
export function dragEvent(
	down: ReactPointerEvent,
	label: string,
	color: string,
	resolve: (x: number, y: number) => DropAt | null,
	drop: (at: DropAt) => void,
) {
	if (down.button !== 0 || down.pointerType === "touch") return;
	const startX = down.clientX;
	const startY = down.clientY;
	let ghost: HTMLDivElement | null = null;
	let target: DropAt | null = null;
	let lit: Element | null = null;

	const light = (el: Element | null | undefined) => {
		if (lit === el) return;
		lit?.removeAttribute("data-drop");
		lit = el ?? null;
		lit?.setAttribute("data-drop", "");
	};
	const move = (event: PointerEvent) => {
		if (!ghost) {
			if (Math.hypot(event.clientX - startX, event.clientY - startY) < 5)
				return;
			ghost = document.createElement("div");
			ghost.style.cssText = `position:fixed;z-index:60;pointer-events:none;max-width:16rem;padding:0.25rem 0.625rem;border-radius:0.5rem;font-size:0.75rem;line-height:1.25;font-weight:500;box-shadow:0 8px 24px rgb(17 24 39/0.14);background:color-mix(in srgb, ${color} 22%, var(--color-elevated));color:color-mix(in srgb, ${color} 75%, var(--color-label));border-inline-start:3px solid ${color}`;
			document.body.append(ghost);
			document.body.style.cursor = "grabbing";
		}
		target = resolve(event.clientX, event.clientY);
		light(target?.el);
		ghost.replaceChildren();
		const title = document.createElement("div");
		title.textContent = label;
		title.style.cssText =
			"overflow:hidden;text-overflow:ellipsis;white-space:nowrap";
		ghost.append(title);
		if (target) {
			const where = document.createElement("div");
			where.textContent = target.caption;
			where.style.cssText = "opacity:0.7;font-size:0.6875rem";
			ghost.append(where);
		}
		ghost.style.left = `${event.clientX + 12}px`;
		ghost.style.top = `${event.clientY + 12}px`;
	};
	const finish = () => {
		window.removeEventListener("pointermove", move);
		window.removeEventListener("pointerup", up);
		window.removeEventListener("keydown", key);
		light(null);
		ghost?.remove();
		document.body.style.cursor = "";
	};
	const up = () => {
		const moved = ghost !== null;
		const at = target;
		finish();
		if (!moved) return;
		const swallow = (event: Event) => event.stopPropagation();
		window.addEventListener("click", swallow, { capture: true, once: true });
		setTimeout(() => window.removeEventListener("click", swallow, true), 0);
		if (at) drop(at);
	};
	const key = (event: KeyboardEvent) => {
		if (event.key === "Escape") {
			target = null;
			up();
		}
	};
	window.addEventListener("pointermove", move);
	window.addEventListener("pointerup", up);
	window.addEventListener("keydown", key);
}
