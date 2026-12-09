import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
	COMMAND_PRIORITY_NORMAL,
	FORMAT_TEXT_COMMAND,
	KEY_DOWN_COMMAND,
} from "lexical";
import { useEffect } from "react";
import { type BlockType, setBlockType } from "./document";

/** Notion's block shortcuts, by the physical key (so they work on any layout). */
const BLOCKS: Record<string, BlockType> = {
	Digit0: "body",
	Digit1: "title",
	Digit2: "heading",
	Digit3: "subheading",
};

/**
 * The shortcuts people carry in from Notion and Apple Notes that Lexical does
 * not ship: strikethrough, code and highlight, and block types on Mod+Alt.
 * Bold, italic, underline and undo are Lexical's own.
 */
export function ShortcutsPlugin() {
	const [editor] = useLexicalComposerContext();
	useEffect(
		() =>
			editor.registerCommand(
				KEY_DOWN_COMMAND,
				(event) => {
					const mod = event.metaKey || event.ctrlKey;
					if (!mod) return false;
					const run = (action: () => void) => {
						event.preventDefault();
						action();

						return true;
					};
					if (event.shiftKey && !event.altKey) {
						if (event.code === "KeyS")
							return run(() =>
								editor.dispatchCommand(FORMAT_TEXT_COMMAND, "strikethrough"),
							);
						if (event.code === "KeyH")
							return run(() =>
								editor.dispatchCommand(FORMAT_TEXT_COMMAND, "highlight"),
							);
						if (event.code === "Digit7")
							return run(() => setBlockType(editor, "number"));
						if (event.code === "Digit8")
							return run(() => setBlockType(editor, "bullet"));
						if (event.code === "Digit9")
							return run(() => setBlockType(editor, "check"));
					}
					if (!(event.shiftKey || event.altKey) && event.code === "KeyE") {
						return run(() =>
							editor.dispatchCommand(FORMAT_TEXT_COMMAND, "code"),
						);
					}
					if (event.altKey && !event.shiftKey) {
						const type = BLOCKS[event.code];
						if (type) return run(() => setBlockType(editor, type));
					}

					return false;
				},
				COMMAND_PRIORITY_NORMAL,
			),
		[editor],
	);

	return null;
}
