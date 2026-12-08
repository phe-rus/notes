import { HashtagNode } from "@lexical/hashtag";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { TableCellNode } from "@lexical/table";
import { $getNearestNodeOfType, mergeRegister } from "@lexical/utils";
import {
	$getSelection,
	$isRangeSelection,
	BLUR_COMMAND,
	COMMAND_PRIORITY_LOW,
	FOCUS_COMMAND,
	SELECTION_CHANGE_COMMAND,
} from "lexical";
import { useEffect } from "react";
import { computeSheet } from "../../../../utils/sheet";
import { tagHue } from "../../../../utils/tag-hue";

const NUMBER = /^[-+]?[$€£]?\d[\d,]*(\.\d+)?%?$/;

/**
 * Keeps a table's cells marked for the page: a cell holding a number (or a
 * formula that gives one) sits on the right edge, and a formula cell shows its
 * result until you put the cursor in it. Only the page is touched, never the
 * document: the formula stays the cell's text.
 */
export function NumericCellsPlugin() {
	const [editor] = useLexicalComposerContext();

	useEffect(() => {
		let editing: HTMLElement | null = null;
		const mark = (next: HTMLElement | null) => {
			if (editing === next) return;
			if (editing) delete editing.dataset.editing;
			editing = next;
			if (editing) editing.dataset.editing = "";
		};
		const read = () => {
			const root = editor.getRootElement();
			const selection = $getSelection();
			const cell = $isRangeSelection(selection)
				? $getNearestNodeOfType(selection.anchor.getNode(), TableCellNode)
				: null;
			// Lexical focuses the whole page, so a cell never has CSS focus-within.
			mark(
				cell && root?.contains(root.ownerDocument.activeElement)
					? editor.getElementByKey(cell.getKey())
					: null,
			);
			return false;
		};
		const stop = mergeRegister(
			editor.registerUpdateListener(({ editorState }) =>
				editorState.read(read),
			),
			editor.registerCommand(
				SELECTION_CHANGE_COMMAND,
				read,
				COMMAND_PRIORITY_LOW,
			),
			editor.registerCommand(FOCUS_COMMAND, read, COMMAND_PRIORITY_LOW),
			editor.registerCommand(
				BLUR_COMMAND,
				() => {
					mark(null);
					return false;
				},
				COMMAND_PRIORITY_LOW,
			),
		);
		return () => {
			stop();
			mark(null);
		};
	}, [editor]);

	useEffect(() => {
		// A formula depends on other cells, so the whole table is read again, once a frame at most.
		const pending = new Set<HTMLTableElement>();
		let frame = 0;
		const refresh = () => {
			frame = 0;
			for (const table of pending) {
				if (!table.isConnected) continue;
				const rows = [...table.rows].map((row) => [...row.cells]);
				const results = computeSheet(
					rows.map((row) => row.map((cell) => (cell.textContent ?? "").trim())),
				);
				rows.forEach((row, r) => {
					row.forEach((cell, c) => {
						const result = results[r]?.[c] ?? null;
						// Only what changed is written, so the page is not restyled for nothing.
						if (result === null) {
							if (cell.dataset.result !== undefined) delete cell.dataset.result;
						} else if (cell.dataset.result !== result)
							cell.dataset.result = result;
						const shown = result ?? (cell.textContent ?? "").trim();
						const isNumber = NUMBER.test(shown);
						if (isNumber && cell.dataset.num === undefined)
							cell.dataset.num = "";
						else if (!isNumber && cell.dataset.num !== undefined)
							delete cell.dataset.num;
					});
				});
			}
			pending.clear();
		};
		const stop = editor.registerMutationListener(TableCellNode, (mutations) => {
			for (const [key, kind] of mutations) {
				if (kind === "destroyed") continue;
				const table = editor.getElementByKey(key)?.closest("table");
				if (table) pending.add(table);
			}
			if (!frame) frame = requestAnimationFrame(refresh);
		});

		return () => {
			stop();
			cancelAnimationFrame(frame);
		};
	}, [editor]);

	return null;
}

/** Gives every #tag in the page its own hue, from its name. */
export function TagHuePlugin({
	onOpenTag,
}: {
	onOpenTag?: (tag: string) => void;
}) {
	const [editor] = useLexicalComposerContext();

	// A tag is a link: clicking it (not selecting text) opens the notes that carry it.
	useEffect(
		() =>
			editor.registerRootListener((root, previous) => {
				const open = (event: MouseEvent) => {
					const tag = (event.target as HTMLElement).closest<HTMLElement>(
						".note-tag",
					);
					if (!tag || !window.getSelection()?.isCollapsed) return;
					const name = tag.textContent?.replace(/^#/, "");
					if (name) onOpenTag?.(name);
				};
				previous?.removeEventListener("click", open as EventListener);
				root?.addEventListener("click", open);
			}),
		[editor, onOpenTag],
	);

	useEffect(
		() =>
			editor.registerMutationListener(HashtagNode, (mutations) => {
				for (const [key, kind] of mutations) {
					if (kind === "destroyed") continue;
					const tag = editor.getElementByKey(key);
					if (tag)
						tag.style.setProperty(
							"--tag-hue",
							String(tagHue(tag.textContent ?? "")),
						);
				}
			}),
		[editor],
	);

	return null;
}
