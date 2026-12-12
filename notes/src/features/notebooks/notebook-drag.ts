import type { PointerEvent } from "react";
import {
	ALL_NOTES_ID,
	type Artifact,
	isWithin,
} from "@/features/notebooks/notebook";
import type { Notebook } from "@/features/notebooks/notebook-state";
import { INDENT } from "@/features/notebooks/notebook-styles";
import { setLifting } from "@/lib/touch-lift";

type Zone = "before" | "after" | "inside";
type Drop = {
	row: HTMLElement;
	target: Artifact;
	zone: Zone;
	/** Where the line sits: the level of the row it lands beside. */
	depth: number;
	/** An open branch taking a note "after" it means as its first child. */
	asFirstChild: string | null;
};

const START_DISTANCE = 5;
const EDGE = 44;
const OPEN_AFTER_MS = 650;
/** A finger must rest this long before a row lifts, so a swipe still scrolls the list. */
const HOLD_MS = 320;
/** A finger drifting further than this while waiting is a scroll, not a lift. */
const HOLD_SLOP = 8;

/**
 * Drag and drop for the tree, driven by the pointer (the desktop webview does not start the
 * browser's own drag). A drag lifts a ghost of the row, draws a thin line where it will land
 * (stepped in to the level it joins) or tints the row it would go inside, opens a branch it
 * rests on, and scrolls the list at its edges. Nothing here is React state, so a drag never
 * re-renders the tree.
 */
export function useTreeDrag(
	notebook: Notebook,
	onOpenFolder: (id: string) => void,
) {
	const { byId, childrenOf } = notebook;

	const depthOf = (artifact: Artifact) => {
		let depth = 0;
		for (let at = byId.get(artifact.parentId ?? ""); at; ) {
			depth += 1;
			at = byId.get(at.parentId ?? "");
		}
		return depth;
	};

	/** What dropping on `target` would do, or null when it is not allowed. */
	const dropFor = (
		from: Artifact,
		row: HTMLElement,
		target: Artifact,
		clientY: number,
	): Drop | null => {
		if (target.id === ALL_NOTES_ID || target.id === from.id) return null;
		if (isWithin(byId, from.id, target.id)) return null;
		const box = row.getBoundingClientRect();
		const ratio = (clientY - box.top) / box.height;
		let zone: Zone =
			ratio < 0.28 ? "before" : ratio > 0.72 ? "after" : "inside";
		// The top of the notebook holds folders only: a note beside a top-level row goes inside it, or nowhere.
		if (from.kind === "file" && target.parentId === null && zone !== "inside") {
			if (target.kind !== "folder") return null;
			zone = "inside";
		}
		const depth = depthOf(target);
		const open =
			row.querySelector("[aria-expanded]")?.getAttribute("aria-expanded") ===
			"true";
		const first = childrenOf(target.id)[0];
		const asFirstChild =
			zone === "after" && open && first && first.id !== from.id
				? first.id
				: null;

		return { row, target, zone, depth, asFirstChild };
	};

	const commit = (from: Artifact, drop: Drop) => {
		const { target, zone, asFirstChild } = drop;
		if (zone === "inside") {
			onOpenFolder(target.id);
			void notebook.move(from.id, target.id, null);
		} else if (asFirstChild) {
			onOpenFolder(target.id);
			void notebook.move(from.id, target.id, asFirstChild);
		} else if (zone === "before") {
			void notebook.move(from.id, target.parentId, target.id);
		} else {
			const siblings = childrenOf(target.parentId);
			const next = siblings[siblings.indexOf(target) + 1]?.id ?? null;
			if (next !== from.id) void notebook.move(from.id, target.parentId, next);
		}
	};

	return (artifact: Artifact) => {
		const { id } = artifact;
		const fixed = id === ALL_NOTES_ID;

		return {
			source: {
				onPointerDown(event: PointerEvent<HTMLElement>) {
					if (fixed || event.button !== 0 || notebook.editingId === id) return;
					startDrag(event, artifact);
				},
			},
			target: { "data-row-id": id },
		};
	};

	function startDrag(event: PointerEvent<HTMLElement>, from: Artifact) {
		const grip = event.currentTarget;
		const sourceRow = grip.closest<HTMLElement>("[data-row-id]");
		if (!sourceRow) return;
		const startX = event.clientX;
		const startY = event.clientY;
		let started = false;
		let ghost: HTMLElement | null = null;
		let line: HTMLElement | null = null;
		let drop: Drop | null = null;
		let openTimer: ReturnType<typeof setTimeout> | undefined;
		let openFor: string | null = null;
		let pointerY = startY;
		let frame = 0;
		const scroller = scrollParent(sourceRow);

		const clearOpenTimer = () => {
			clearTimeout(openTimer);
			openTimer = undefined;
			openFor = null;
		};

		const touch = event.pointerType === "touch";
		let holdTimer: ReturnType<typeof setTimeout> | undefined;
		const noMenu = (e: Event) => e.preventDefault();

		const begin = () => {
			started = true;
			if (touch) {
				navigator.vibrate?.(12);
				setLifting(true);
			}
			const box = grip.getBoundingClientRect();
			ghost = grip.cloneNode(true) as HTMLElement;
			ghost.removeAttribute("data-note-target");
			Object.assign(ghost.style, {
				position: "fixed",
				left: `${startX + 14}px`,
				top: `${startY + 10}px`,
				width: `${Math.min(box.width, 220)}px`,
				zIndex: "60",
				pointerEvents: "none",
				background: touch ? "var(--color-paper)" : "var(--color-sidebar)",
				borderRadius: "10px",
				boxShadow: "0 8px 24px rgb(0 0 0 / 0.16), 0 0 0 1px rgb(0 0 0 / 0.06)",
				opacity: "0.95",
			});
			document.body.append(ghost);
			line = document.createElement("div");
			Object.assign(line.style, {
				position: "fixed",
				display: "none",
				zIndex: "59",
				pointerEvents: "none",
				boxSizing: "border-box",
			});
			document.body.append(line);
			sourceRow.style.opacity = "0.4";
			document.body.style.cursor = "grabbing";
			document.body.style.userSelect = "none";
			tick();
		};

		const showDrop = () => {
			if (!line) return;
			if (!drop) {
				line.style.display = "none";
				return;
			}
			const box = drop.row.getBoundingClientRect();
			line.replaceChildren();
			line.style.display = "block";
			if (drop.zone === "inside") {
				Object.assign(line.style, {
					left: `${box.left}px`,
					top: `${box.top}px`,
					width: `${box.width}px`,
					height: `${box.height}px`,
					borderRadius: "8px",
					background:
						"color-mix(in srgb, var(--color-accent) 14%, transparent)",
					outline:
						"1.5px solid color-mix(in srgb, var(--color-accent) 55%, transparent)",
					outlineOffset: "-1.5px",
				});
				return;
			}
			const level = drop.asFirstChild ? drop.depth + 1 : drop.depth;
			const left = box.left + 8 + level * INDENT;
			const y = drop.zone === "before" ? box.top : box.bottom;
			Object.assign(line.style, {
				left: `${left}px`,
				top: `${y - 1}px`,
				width: `${Math.max(24, box.right - left - 4)}px`,
				height: "2px",
				borderRadius: "1px",
				background: "var(--color-accent)",
				outline: "none",
			});
			const dot = document.createElement("span");
			Object.assign(dot.style, {
				position: "absolute",
				left: "-4px",
				top: "-3px",
				width: "8px",
				height: "8px",
				borderRadius: "50%",
				border: "2px solid var(--color-accent)",
				background: touch ? "var(--color-paper)" : "var(--color-sidebar)",
				boxSizing: "border-box",
			});
			line.append(dot);
		};

		/** Edge scrolling, one step a frame while the pointer rests near the top or bottom of the list. */
		const tick = () => {
			if (!started) return;
			if (scroller) {
				const box = scroller.getBoundingClientRect();
				if (pointerY < box.top + EDGE)
					scroller.scrollTop -= Math.ceil((box.top + EDGE - pointerY) / 6);
				else if (pointerY > box.bottom - EDGE)
					scroller.scrollTop += Math.ceil((pointerY - (box.bottom - EDGE)) / 6);
			}
			frame = requestAnimationFrame(tick);
		};

		const update = (x: number, y: number) => {
			pointerY = y;
			if (ghost) {
				ghost.style.transform = `translate(${x - startX}px, ${y - startY}px)`;
			}
			const under = document
				.elementsFromPoint(x, y)
				.find(
					(el): el is HTMLElement =>
						el instanceof HTMLElement && el.matches("[data-row-id]"),
				);
			const target = under ? byId.get(under.dataset.rowId ?? "") : undefined;
			drop = under && target ? dropFor(from, under, target, y) : null;
			showDrop();
			// Resting on a closed branch opens it, so a note can be dropped deep inside.
			if (
				drop?.zone === "inside" &&
				under?.querySelector("[aria-expanded='false']")
			) {
				if (openFor !== drop.target.id) {
					clearOpenTimer();
					openFor = drop.target.id;
					const opening = drop.target.id;
					openTimer = setTimeout(() => onOpenFolder(opening), OPEN_AFTER_MS);
				}
			} else clearOpenTimer();
		};

		const finish = (cancel: boolean) => {
			clearTimeout(holdTimer);
			setLifting(false);
			window.removeEventListener("contextmenu", noMenu, true);
			window.removeEventListener("pointermove", onMove);
			window.removeEventListener("pointerup", onUp);
			window.removeEventListener("pointercancel", onCancel);
			window.removeEventListener("keydown", onKey, true);
			cancelAnimationFrame(frame);
			clearOpenTimer();
			if (!started) return;
			ghost?.remove();
			line?.remove();
			sourceRow.style.opacity = "";
			document.body.style.cursor = "";
			document.body.style.userSelect = "";
			// The release must not also open the row it was lifted from.
			const swallow = (e: Event) => {
				e.stopPropagation();
				e.preventDefault();
			};
			window.addEventListener("click", swallow, { capture: true, once: true });
			setTimeout(() => window.removeEventListener("click", swallow, true), 50);
			if (!cancel && drop) commit(from, drop);
		};

		const onMove = (e: globalThis.PointerEvent) => {
			if (!started && touch) {
				// Waiting for the hold: moving first means the user is scrolling.
				if (Math.hypot(e.clientX - startX, e.clientY - startY) > HOLD_SLOP)
					finish(true);
				return;
			}
			if (!started) {
				if (Math.hypot(e.clientX - startX, e.clientY - startY) < START_DISTANCE)
					return;
				begin();
			}
			update(e.clientX, e.clientY);
		};
		const onUp = () => finish(false);
		const onCancel = () => finish(true);
		const onKey = (e: KeyboardEvent) => {
			if (e.key === "Escape") {
				e.stopPropagation();
				finish(true);
			}
		};

		if (touch) {
			window.addEventListener("contextmenu", noMenu, true);
			holdTimer = setTimeout(() => {
				if (!started) {
					begin();
					update(startX, startY);
				}
			}, HOLD_MS);
		}
		window.addEventListener("pointermove", onMove);
		window.addEventListener("pointerup", onUp);
		window.addEventListener("pointercancel", onCancel);
		window.addEventListener("keydown", onKey, true);
	}
}

function scrollParent(from: HTMLElement): HTMLElement | null {
	for (let at = from.parentElement; at; at = at.parentElement) {
		const overflow = getComputedStyle(at).overflowY;
		if (
			(overflow === "auto" || overflow === "scroll") &&
			at.scrollHeight > at.clientHeight
		)
			return at;
	}
	return null;
}
