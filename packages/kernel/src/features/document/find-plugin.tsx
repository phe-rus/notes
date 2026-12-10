import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { ChevronDownIcon } from "@passui/icons/chevron-down";
import { ChevronUpIcon } from "@passui/icons/chevron-up";
import { CloseIcon } from "@passui/icons/close";
import { useCallback, useEffect, useRef, useState } from "react";
import { IconButton } from "../../components/icon-button";

type Found = { ranges: Range[] };

/** Every place the text shows up in the note, as DOM ranges over its text. */
function search(root: HTMLElement, query: string): Found {
	const ranges: Range[] = [];
	const needle = query.toLowerCase();
	if (!needle) return { ranges };
	const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
	for (let node = walker.nextNode(); node; node = walker.nextNode()) {
		const text = (node.textContent ?? "").toLowerCase();
		for (
			let at = text.indexOf(needle);
			at >= 0;
			at = text.indexOf(needle, at + needle.length)
		) {
			const range = document.createRange();
			range.setStart(node, at);
			range.setEnd(node, at + needle.length);
			ranges.push(range);
		}
	}

	return { ranges };
}

/** Ctrl+F in a note: a small bar that marks every match and steps through them. */
export function FindPlugin() {
	const [editor] = useLexicalComposerContext();
	const [open, setOpen] = useState(false);
	const [query, setQuery] = useState("");
	const [found, setFound] = useState<Found>({ ranges: [] });
	const [at, setAt] = useState(0);
	const field = useRef<HTMLInputElement>(null);

	const close = useCallback(() => {
		setOpen(false);
		CSS.highlights.delete("find-match");
		CSS.highlights.delete("find-current");
		editor.focus();
	}, [editor]);

	// Ctrl+F opens it while a note is open; Escape closes it.
	useEffect(() => {
		const onKey = (event: KeyboardEvent) => {
			if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "f") {
				if (!editor.getRootElement()) return;
				event.preventDefault();
				setOpen(true);
				requestAnimationFrame(() => {
					field.current?.focus();
					field.current?.select();
				});
			}
		};
		document.addEventListener("keydown", onKey);

		return () => document.removeEventListener("keydown", onKey);
	}, [editor]);

	// Look again whenever the word or the note changes.
	useEffect(() => {
		if (!open) return;
		const run = () => {
			const root = editor.getRootElement();
			if (!root) return;
			const next = search(root, query);
			setFound(next);
			setAt((now) => (now < next.ranges.length ? now : 0));
		};
		run();

		return editor.registerUpdateListener(() => requestAnimationFrame(run));
	}, [editor, open, query]);

	// Paint the matches and bring the current one into view.
	useEffect(() => {
		if (!open) return;
		CSS.highlights.set("find-match", new Highlight(...found.ranges));
		const current = found.ranges[at];
		if (current) {
			CSS.highlights.set("find-current", new Highlight(current));
			const target = current.startContainer.parentElement;
			target?.scrollIntoView({ block: "center", behavior: "smooth" });
		} else CSS.highlights.delete("find-current");
	}, [open, found, at]);

	useEffect(
		() => () => {
			CSS.highlights.delete("find-match");
			CSS.highlights.delete("find-current");
		},
		[],
	);

	if (!open) return null;
	const total = found.ranges.length;
	const step = (by: number) => {
		if (total) setAt((now) => (now + by + total) % total);
	};

	return (
		<fieldset
			aria-label="Find in note"
			className="absolute top-14 right-6 z-40 m-0 flex min-w-0 items-center gap-1 rounded-xl border border-separator bg-paper px-2 py-1 font-sans shadow-lg"
		>
			<input
				ref={field}
				aria-label="Find in this note"
				placeholder="Find in note"
				value={query}
				onChange={(event) => {
					setQuery(event.target.value);
					setAt(0);
				}}
				onKeyDown={(event) => {
					event.stopPropagation();
					if (event.key === "Enter") {
						event.preventDefault();
						step(event.shiftKey ? -1 : 1);
					} else if (event.key === "Escape") close();
				}}
				className="h-7 w-44 bg-transparent px-1 text-footnote outline-none"
			/>
			<span className="min-w-12 text-center text-caption2 text-label-tertiary tabular-nums">
				{query ? (total ? `${at + 1} of ${total}` : "None") : ""}
			</span>
			<IconButton
				label="Previous match"
				onClick={() => step(-1)}
				className="size-6!"
			>
				<ChevronUpIcon />
			</IconButton>
			<IconButton
				label="Next match"
				onClick={() => step(1)}
				className="size-6!"
			>
				<ChevronDownIcon />
			</IconButton>
			<IconButton label="Close find" onClick={close} className="size-6!">
				<CloseIcon />
			</IconButton>
		</fieldset>
	);
}
