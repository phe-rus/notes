import { $isCodeNode } from "@lexical/code";
import { registerCodeHighlighting } from "@lexical/code-prism";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $getNearestNodeFromDOMNode } from "lexical";
import { useEffect } from "react";

/** Languages a code block's label cycles through; "markup" is HTML. */
const LANGUAGES = [
	"plain",
	"javascript",
	"typescript",
	"python",
	"rust",
	"json",
	"css",
	"markup",
	"sql",
	"c",
];

/**
 * Code blocks: coloured by language, with the language shown top left (click
 * it for the next one) and Copy top right. Both are painted by CSS on
 * `.code-block`; this reads the click and sees which of them it landed on.
 */
export function CodeBlockPlugin() {
	const [editor] = useLexicalComposerContext();

	useEffect(() => registerCodeHighlighting(editor), [editor]);

	useEffect(() => {
		const root = editor.getRootElement();
		if (!root) return;
		const onClick = (event: MouseEvent) => {
			const block = (event.target as HTMLElement).closest<HTMLElement>(
				"code.code-block",
			);
			if (!block) return;
			const rect = block.getBoundingClientRect();
			if (event.clientY - rect.top > 32) return;
			if (rect.right - event.clientX < 80) {
				let text = "";
				editor.read(() => {
					const node = $getNearestNodeFromDOMNode(block);
					text = node ? node.getTextContent() : block.innerText;
				});
				void navigator.clipboard?.writeText(text);
				block.dataset.copied = "";
				window.setTimeout(() => delete block.dataset.copied, 1500);
			} else if (event.clientX - rect.left < 120) {
				editor.update(() => {
					const node = $getNearestNodeFromDOMNode(block);
					if (!$isCodeNode(node)) return;
					const at = LANGUAGES.indexOf(node.getLanguage() ?? "plain");
					node.setLanguage(LANGUAGES[(at + 1) % LANGUAGES.length]);
				});
			}
		};
		root.addEventListener("click", onClick);

		return () => root.removeEventListener("click", onClick);
	}, [editor]);

	return null;
}
