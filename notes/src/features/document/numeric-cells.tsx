import { HashtagNode } from "@lexical/hashtag";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { TableCellNode } from "@lexical/table";
import { useEffect } from "react";
import { tagHue } from "@/lib/tag-hue";

const NUMBER = /^[-+]?[$€£]?\d[\d,]*(\.\d+)?%?$/;

/**
 * Marks table cells that hold a number, so a column of figures lines up on
 * its right edge like a sheet. Only the page is touched, never the document.
 */
export function NumericCellsPlugin() {
	const [editor] = useLexicalComposerContext();

	useEffect(
		() =>
			editor.registerMutationListener(
				TableCellNode,
				(mutations) => {
					for (const [key, kind] of mutations) {
						if (kind === "destroyed") continue;
						const cell = editor.getElementByKey(key);
						if (!cell) continue;
						// A header names its column, so it stays on the left.
						const isNumber = NUMBER.test((cell.textContent ?? "").trim());
						if (isNumber) cell.dataset.num = "";
						else delete cell.dataset.num;
					}
				},
				{ skipInitialization: false },
			),
		[editor],
	);

	return null;
}

/** Gives every #tag in the page its own hue, from its name. */
export function TagHuePlugin() {
	const [editor] = useLexicalComposerContext();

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
