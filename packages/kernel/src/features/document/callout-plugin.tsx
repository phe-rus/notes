import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $getNearestNodeFromDOMNode } from "lexical";
import { useEffect } from "react";
import {
	$isCalloutNode,
	type CalloutNode,
	type CalloutTone,
} from "./blocks/callout-node";

const TONES: CalloutTone[] = ["note", "tip", "warning"];

/** The round mark on a callout is a button: each click moves to the next tone. */
export function CalloutPlugin() {
	const [editor] = useLexicalComposerContext();

	useEffect(() => {
		const root = editor.getRootElement();
		if (!root) return;
		const onClick = (event: MouseEvent) => {
			const box = (event.target as HTMLElement).closest<HTMLElement>(
				".callout",
			);
			if (!box) return;
			const rect = box.getBoundingClientRect();
			// The mark sits in the left 2.75rem of the box, near the top.
			if (event.clientX - rect.left > 44 || event.clientY - rect.top > 44)
				return;
			editor.update(() => {
				const node = $getNearestNodeFromDOMNode(box);
				if (!$isCalloutNode(node)) return;
				const callout = node as CalloutNode;
				callout.setTone(
					TONES[(TONES.indexOf(callout.getTone()) + 1) % TONES.length],
				);
			});
		};
		root.addEventListener("click", onClick);

		return () => root.removeEventListener("click", onClick);
	}, [editor]);

	return null;
}
