import { HashtagNode } from "@lexical/hashtag";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { TableCellNode } from "@lexical/table";
import { useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { computeSheet } from "@/lib/sheet";
import { tagHue } from "@/lib/tag-hue";

const NUMBER = /^[-+]?[$€£]?\d[\d,]*(\.\d+)?%?$/;

/**
 * Keeps a table's cells marked for the page: a cell holding a number (or a
 * formula that gives one) sits on the right edge, and a formula cell shows its
 * result until you put the cursor in it. Only the page is touched, never the
 * document: the formula stays the cell's text.
 */
export function NumericCellsPlugin() {
	const [editor] = useLexicalComposerContext();

	useEffect(
		() =>
			editor.registerMutationListener(TableCellNode, (mutations) => {
				// A formula depends on other cells, so the whole table is read again.
				const tables = new Set<HTMLTableElement>();
				for (const [key, kind] of mutations) {
					if (kind === "destroyed") continue;
					const table = editor.getElementByKey(key)?.closest("table");
					if (table) tables.add(table);
				}
				for (const table of tables) {
					const rows = [...table.rows].map((row) => [...row.cells]);
					const results = computeSheet(
						rows.map((row) =>
							row.map((cell) => (cell.textContent ?? "").trim()),
						),
					);
					rows.forEach((row, r) => {
						row.forEach((cell, c) => {
							const result = results[r]?.[c] ?? null;
							if (result === null) delete cell.dataset.result;
							else cell.dataset.result = result;
							const shown = result ?? (cell.textContent ?? "").trim();
							const isNumber = NUMBER.test(shown);
							if (isNumber) cell.dataset.num = "";
							else delete cell.dataset.num;
						});
					});
				}
			}),
		[editor],
	);

	return null;
}

/** Gives every #tag in the page its own hue, from its name. */
export function TagHuePlugin() {
	const [editor] = useLexicalComposerContext();
	const navigate = useNavigate();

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
					if (name) void navigate({ to: "/tag/$tag", params: { tag: name } });
				};
				previous?.removeEventListener("click", open as EventListener);
				root?.addEventListener("click", open);
			}),
		[editor, navigate],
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
