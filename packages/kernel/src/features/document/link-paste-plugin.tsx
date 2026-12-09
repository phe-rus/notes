import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
	$getSelection,
	$isParagraphNode,
	$isRangeSelection,
	COMMAND_PRIORITY_LOW,
	PASTE_COMMAND,
} from "lexical";
import { useEffect } from "react";
import { INSERT_LINK_CARD_COMMAND } from "./blocks/link-card-node";
import { sanitizeUrl } from "./safe-url";

/**
 * A web address pasted onto an empty line becomes a link card (address only;
 * nothing is fetched until you press Preview on it). Anywhere else a paste
 * stays what it was.
 */
export function LinkPastePlugin() {
	const [editor] = useLexicalComposerContext();

	useEffect(
		() =>
			editor.registerCommand(
				PASTE_COMMAND,
				(event) => {
					const text =
						event instanceof ClipboardEvent
							? (event.clipboardData?.getData("text/plain") ?? "").trim()
							: "";
					if (!/^https?:\/\/\S+$/i.test(text) || !sanitizeUrl(text))
						return false;
					const selection = $getSelection();
					if (!$isRangeSelection(selection) || !selection.isCollapsed())
						return false;
					const block = selection.anchor.getNode().getTopLevelElement();
					if (!$isParagraphNode(block) || block.getTextContent() !== "")
						return false;
					event.preventDefault();
					editor.dispatchCommand(INSERT_LINK_CARD_COMMAND, { url: text });

					return true;
				},
				COMMAND_PRIORITY_LOW,
			),
		[editor],
	);

	return null;
}
