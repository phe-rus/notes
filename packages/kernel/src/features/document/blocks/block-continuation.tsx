import { $isListNode } from "@lexical/list";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $isTableNode } from "@lexical/table";
import { $createParagraphNode, $isDecoratorNode, RootNode } from "lexical";
import { useEffect } from "react";
import { $isPenNode } from "./pen/pen-node";
import { $isToggleNode } from "./toggle-node";

export function BlockContinuationPlugin() {
	const [editor] = useLexicalComposerContext();
	useEffect(
		() =>
			editor.registerNodeTransform(RootNode, (root) => {
				// The Pen's hidden layer always sits last; the line to carry on in goes before it.
				const last = root.getLastChild();
				const block = $isPenNode(last) ? last.getPreviousSibling() : last;
				if (
					$isTableNode(block) ||
					$isListNode(block) ||
					$isDecoratorNode(block) ||
					$isToggleNode(block)
				) {
					const paragraph = $createParagraphNode();
					if ($isPenNode(last)) last.insertBefore(paragraph);
					else root.append(paragraph);
				}
			}),
		[editor],
	);

	return null;
}
