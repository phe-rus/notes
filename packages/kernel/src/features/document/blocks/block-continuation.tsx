import { $isListNode } from "@lexical/list";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $isTableNode } from "@lexical/table";
import { $createParagraphNode, $isDecoratorNode, RootNode } from "lexical";
import { useEffect } from "react";

export function BlockContinuationPlugin() {
	const [editor] = useLexicalComposerContext();
	useEffect(
		() =>
			editor.registerNodeTransform(RootNode, (root) => {
				if (
					$isTableNode(root.getLastChild()) ||
					$isListNode(root.getLastChild()) ||
					$isDecoratorNode(root.getLastChild())
				) {
					root.append($createParagraphNode());
				}
			}),
		[editor],
	);

	return null;
}
