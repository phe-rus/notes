import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $isHeadingNode } from "@lexical/rich-text";
import {
	$getNearestNodeFromDOMNode,
	$getRoot,
	$getSelection,
	$getState,
	$isRangeSelection,
	$setState,
	createState,
} from "lexical";
import { useEffect } from "react";

/** Saved with the heading in the note, so a folded section stays folded. */
export const collapsedState = createState("collapsed", {
	parse: (value) => value === true,
});

/** The space left of a heading that its arrow lives in. */
const ARROW_ZONE = 28;

/**
 * Collapsible headings: every heading but the note's name (the first line)
 * gets an arrow in the left gutter. Folding hides everything under it, up to
 * the next heading of the same size or bigger. The hiding is drawn by CSS from
 * `data-folded`, set here after every change; the note itself keeps all of it.
 */
export function HeadingFoldPlugin() {
	const [editor] = useLexicalComposerContext();

	// Mark what is foldable, what is folded and what is hidden by a fold.
	useEffect(() => {
		const apply = () => {
			const marks = new Map<
				string,
				{ foldable: boolean; collapsed: boolean; hidden: boolean }
			>();
			editor.read(() => {
				let foldLevel: number | null = null;
				$getRoot()
					.getChildren()
					.forEach((child, index) => {
						const level = $isHeadingNode(child)
							? Number(child.getTag().slice(1))
							: null;
						if (level !== null && foldLevel !== null && level <= foldLevel)
							foldLevel = null;
						const hidden =
							foldLevel !== null && child.getType() !== "pen-layer";
						const foldable = level !== null && index > 0 && !hidden;
						const collapsed =
							foldable && $getState(child, collapsedState) === true;
						if (collapsed && level !== null) foldLevel = level;
						marks.set(child.getKey(), { foldable, collapsed, hidden });
					});
			});
			for (const [key, mark] of marks) {
				const element = editor.getElementByKey(key);
				if (!element) continue;
				const set = (name: string, on: boolean) => {
					if (on !== element.hasAttribute(name))
						on ? element.setAttribute(name, "") : element.removeAttribute(name);
				};
				set("data-foldable", mark.foldable);
				set("data-collapsed", mark.collapsed);
				set("data-folded", mark.hidden);
			}
		};
		apply();

		return editor.registerUpdateListener(apply);
	}, [editor]);

	// A press on the arrow folds or opens the section.
	useEffect(() => {
		const root = editor.getRootElement();
		if (!root) return;
		const press = (event: MouseEvent) => {
			const heading = (event.target as Element).closest("[data-foldable]");
			if (!heading || !root.contains(heading)) return;
			const box = heading.getBoundingClientRect();
			const rtl = getComputedStyle(heading).direction === "rtl";
			const outside = rtl
				? event.clientX - box.right
				: box.left - event.clientX;
			if (outside < 0 || outside > ARROW_ZONE) return;
			event.preventDefault();
			editor.update(() => {
				const node = $getNearestNodeFromDOMNode(heading);
				if (!node || !$isHeadingNode(node)) return;
				const now = $getState(node, collapsedState) === true;
				$setState(node, collapsedState, !now);
				// Folding must not leave the caret inside what just disappeared.
				if (!now) {
					const selection = $getSelection();
					if ($isRangeSelection(selection)) node.selectEnd();
				}
			});
		};
		root.addEventListener("mousedown", press);

		return () => root.removeEventListener("mousedown", press);
	}, [editor]);

	// The arrow takes the slot beside a heading, so the + and grip step left
	// for it: "+ grip arrow Heading", with no overlap.
	useEffect(() => {
		const root = editor.getRootElement();
		if (!root) return;
		let frame = 0;
		let lastY = -1;
		const move = (event: MouseEvent) => {
			lastY = event.clientY;
			if (frame) return;
			frame = requestAnimationFrame(() => {
				frame = 0;
				const handle =
					document.querySelector<HTMLElement>("[data-drag-handle]");
				if (!handle) return;
				const block = [...root.children].find((child) => {
					const rect = child.getBoundingClientRect();
					return lastY >= rect.top && lastY <= rect.bottom;
				});
				const foldable = block?.hasAttribute("data-foldable") ?? false;
				handle.style.translate = foldable
					? `${getComputedStyle(root).direction === "rtl" ? "" : "-"}1.4rem 0`
					: "";
			});
		};
		document.addEventListener("mousemove", move);

		return () => {
			document.removeEventListener("mousemove", move);
			cancelAnimationFrame(frame);
		};
	}, [editor]);

	return null;
}
