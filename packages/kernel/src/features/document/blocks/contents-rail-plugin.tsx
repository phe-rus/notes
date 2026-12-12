import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $isHeadingNode } from "@lexical/rich-text";
import { cn } from "@passui/react/cn";
import { $getRoot, $getState, $setState } from "lexical";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { surfaceMotion } from "../../../utils/motion";
import { collapsedState } from "./heading-fold-plugin";

type Entry = { key: string; text: string; level: number };

/** Too narrow a page and the strip would sit on the text. */
const MIN_WIDTH = 720;

function scrollParent(element: HTMLElement | null) {
	for (let node = element?.parentElement; node; node = node.parentElement) {
		const overflow = getComputedStyle(node).overflowY;
		if (overflow === "auto" || overflow === "scroll") return node;
	}

	return null;
}

/**
 * The note's contents, as in TipTap's Notion template: a strip of short lines
 * at the page's right edge, one for each heading, the one you are reading in
 * dark. Rest on it and a card lists the headings by name, indented by level;
 * press one to go there. It is not part of the note, and shows nothing until
 * the note has a heading. A heading folded shut is opened on the way.
 */
export function ContentsRailPlugin() {
	const [editor] = useLexicalComposerContext();
	const [entries, setEntries] = useState<Entry[]>([]);
	const [active, setActive] = useState<string | null>(null);
	const [open, setOpen] = useState(false);
	const [place, setPlace] = useState<{ top: number; right: number } | null>(
		null,
	);
	const scroller = useRef<HTMLElement | null>(null);
	const leave = useRef<number>(0);

	// The headings, read again whenever the note changes.
	useEffect(() => {
		const read = () =>
			editor.read(() => {
				const next: Entry[] = [];
				$getRoot()
					.getChildren()
					.forEach((child, index) => {
						// The first line is the note's name, not a section.
						if (index === 0 || !$isHeadingNode(child)) return;
						const text = child.getTextContent().trim();
						if (text)
							next.push({
								key: child.getKey(),
								text,
								level: Number(child.getTag().slice(1)),
							});
					});
				setEntries((old) =>
					old.length === next.length &&
					old.every(
						(e, i) =>
							e.key === next[i]?.key &&
							e.text === next[i]?.text &&
							e.level === next[i]?.level,
					)
						? old
						: next,
				);
			});
		read();

		return editor.registerUpdateListener(read);
	}, [editor]);

	// Where the page's right edge is, so the strip sits on it.
	useEffect(() => {
		const root = editor.getRootElement();
		const parent = scrollParent(root);
		scroller.current = parent;
		if (!parent) return;
		const measure = () => {
			const box = parent.getBoundingClientRect();
			setPlace(
				box.width < MIN_WIDTH
					? null
					: {
							top: box.top + 96,
							right: window.innerWidth - box.right + 16,
						},
			);
		};
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(parent);
		window.addEventListener("resize", measure);

		return () => {
			observer.disconnect();
			window.removeEventListener("resize", measure);
		};
	}, [editor]);

	// Which heading you are on: the last one that has reached the top.
	const track = useCallback(() => {
		const parent = scroller.current;
		if (!parent) return;
		const line = parent.getBoundingClientRect().top + 120;
		let current: string | null = entries[0]?.key ?? null;
		for (const entry of entries) {
			const element = editor.getElementByKey(entry.key);
			if (!element || element.hasAttribute("data-folded")) continue;
			if (element.getBoundingClientRect().top <= line) current = entry.key;
			else break;
		}
		setActive(current);
	}, [editor, entries]);

	useEffect(() => {
		const parent = scroller.current;
		if (!parent) return;
		let frame = 0;
		const onScroll = () => {
			if (frame) return;
			frame = requestAnimationFrame(() => {
				frame = 0;
				track();
			});
		};
		track();
		parent.addEventListener("scroll", onScroll, { passive: true });

		return () => {
			parent.removeEventListener("scroll", onScroll);
			cancelAnimationFrame(frame);
		};
	}, [track]);

	const jump = (target: Entry) => {
		// A heading inside a fold is opened first, or there would be nothing to scroll to.
		editor.update(() => {
			let deepest = target.level;
			const children = $getRoot().getChildren();
			const at = children.findIndex((c) => c.getKey() === target.key);
			for (let i = at - 1; i >= 0; i--) {
				const child = children[i];
				if (!child || !$isHeadingNode(child)) continue;
				const level = Number(child.getTag().slice(1));
				if (level < deepest) {
					deepest = level;
					if ($getState(child, collapsedState) === true)
						$setState(child, collapsedState, false);
				}
			}
		});
		setTimeout(() => {
			editor
				.getElementByKey(target.key)
				?.scrollIntoView({ block: "start", behavior: "smooth" });
		}, 60);
		setOpen(false);
	};

	if (!place || entries.length === 0) return null;
	const top = Math.min(...entries.map((e) => e.level));

	return createPortal(
		// biome-ignore lint/a11y/noStaticElementInteractions: hovering the strip opens the list; the list's own buttons carry the keyboard use
		<div
			className="fixed z-30"
			style={{ top: place.top, right: place.right }}
			onMouseEnter={() => {
				window.clearTimeout(leave.current);
				setOpen(true);
			}}
			onMouseLeave={() => {
				leave.current = window.setTimeout(() => setOpen(false), 160);
			}}
		>
			{/* The strip: a roomy target around lines 16 by 2, 12 apart. */}
			<div
				aria-hidden="true"
				className="flex flex-col items-end gap-3 py-2 pr-1 pl-5"
			>
				{entries.map((entry) => (
					<span
						key={entry.key}
						className="h-0.5 w-4 rounded-full transition-colors duration-150"
						style={{
							background:
								entry.key === active
									? "var(--color-label)"
									: "color-mix(in srgb, var(--color-label) 14%, transparent)",
						}}
					/>
				))}
			</div>
			<AnimatePresence>
				{open && (
					<motion.nav
						{...surfaceMotion("above")}
						aria-label="Contents"
						className={cn(
							"absolute top-0 right-0 flex max-h-[60vh] w-60 flex-col overflow-y-auto rounded-[1.25rem] border border-separator/70 bg-elevated p-2",
							"shadow-[0_16px_48px_rgb(17_24_39/0.06),0_12px_24px_rgb(17_24_39/0.06)]",
						)}
					>
						{entries.map((entry) => (
							<button
								key={entry.key}
								type="button"
								onClick={() => jump(entry)}
								style={{
									paddingInlineStart: `${0.75 + (entry.level - top) * 0.875}rem`,
								}}
								className={cn(
									"min-h-6 w-full shrink-0 truncate rounded-lg py-1 pe-3 text-start text-footnote hover:bg-fill/30",
									entry.key === active
										? "text-accent-text"
										: "text-label-secondary hover:text-label",
								)}
							>
								{entry.text}
							</button>
						))}
					</motion.nav>
				)}
			</AnimatePresence>
		</div>,
		document.body,
	);
}
