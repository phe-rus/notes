import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
	$getSelection,
	$isParagraphNode,
	$isRangeSelection,
	$isRootNode,
} from "lexical";
import { useEffect } from "react";

const HINT = "Type / for commands, : for emoji, @ to mention";

/**
 * Marks the empty paragraph the caret is in with a hint, and clears it the
 * moment there is text or the caret leaves. Drawn by CSS, so it is never in
 * the note.
 */
export function LineHintPlugin() {
	const [editor] = useLexicalComposerContext();
	useEffect(() => {
		let marked: HTMLElement | null = null;
		const clear = () => {
			marked?.removeAttribute("data-line-hint");
			marked = null;
		};

		const stop = editor.registerUpdateListener(({ editorState }) => {
			let key: string | null = null;
			editorState.read(() => {
				const selection = $getSelection();
				if (!$isRangeSelection(selection) || !selection.isCollapsed()) return;
				const node = selection.anchor.getNode();
				if (
					$isParagraphNode(node) &&
					$isRootNode(node.getParent()) &&
					node.isEmpty() &&
					node.getPreviousSibling() !== null
				) {
					key = node.getKey();
				}
			});
			const next = key ? editor.getElementByKey(key) : null;
			if (next === marked) return;
			clear();
			if (next) {
				next.setAttribute("data-line-hint", HINT);
				marked = next;
			}
		});

		return () => {
			stop();
			clear();
		};
	}, [editor]);

	return null;
}
