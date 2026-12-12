import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $getRoot, $getState, createState } from "lexical";
import { useEffect } from "react";
import { NOTE_COLORS, type NoteColor } from "../text-colors";

/**
 * A top-level block's background, one of the note colours (Notion's "Background" on a block).
 * It lives in the block's own state, so it saves with the note and survives copying; a row of
 * columns can carry one as a whole, which is how an image beside its text sits on a tinted card.
 */
export const tintState = createState("tint", {
	parse: (value: unknown): NoteColor | null =>
		typeof value === "string" &&
		(NOTE_COLORS as readonly string[]).includes(value)
			? (value as NoteColor)
			: null,
});

/** Paints each top-level block's tint as an attribute the stylesheet reads. */
export function BlockTintPlugin() {
	const [editor] = useLexicalComposerContext();
	useEffect(() => {
		const paint = () => {
			editor.getEditorState().read(() => {
				for (const block of $getRoot().getChildren()) {
					const element = editor.getElementByKey(block.getKey());
					if (!element) continue;
					const tint = $getState(block, tintState);
					if (tint) element.dataset.tint = tint;
					else delete element.dataset.tint;
				}
			});
		};
		paint();
		return editor.registerUpdateListener(paint);
	}, [editor]);
	return null;
}
