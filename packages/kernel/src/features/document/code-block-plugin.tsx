import { $isCodeNode, CodeNode } from "@lexical/code";
import { PrismTokenizer, registerCodeHighlighting } from "@lexical/code-prism";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $getNearestNodeFromDOMNode } from "lexical";
import { useEffect } from "react";
import { detectLanguage } from "../../utils/detect-language";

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

	// No default language: a block with none is read for what it is, and
	// coloured as that, whether or not its label has caught up yet.
	useEffect(
		() =>
			registerCodeHighlighting(editor, {
				...PrismTokenizer,
				defaultLanguage: null,
				$tokenize(node, language) {
					const lang =
						language ?? detectLanguage(node.getTextContent().slice(0, 4000));

					return PrismTokenizer.$tokenize.call(
						{ ...PrismTokenizer, defaultLanguage: null },
						node,
						lang ?? undefined,
					);
				},
			}),
		[editor],
	);

	// Code is code: the language is read from what is written, and kept up to
	// date as you type, until you pick one yourself from the label.
	useEffect(() => {
		const detected = new Map<string, string>();

		return editor.registerNodeTransform(CodeNode, (node) => {
			const key = node.getKey();
			const current = node.getLanguage();
			if (current && current !== detected.get(key)) return;
			const found = detectLanguage(node.getTextContent().slice(0, 4000));
			if (found && found !== current) {
				node.setLanguage(found);
				detected.set(key, found);
			} else if (!found && current && current === detected.get(key)) {
				node.setLanguage(undefined);
				detected.delete(key);
			}
		});
	}, [editor]);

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
			if (rect.right - event.clientX < 64) {
				let text = "";
				editor.read(() => {
					const node = $getNearestNodeFromDOMNode(block);
					text = node ? node.getTextContent() : block.innerText;
				});
				void navigator.clipboard?.writeText(text);
				block.dataset.copied = "";
				window.setTimeout(() => delete block.dataset.copied, 1500);
			} else if (rect.right - event.clientX < 170) {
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
