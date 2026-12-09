import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $findMatchingParent, mergeRegister } from "@lexical/utils";
import {
	$createParagraphNode,
	$getNearestNodeFromDOMNode,
	$getSelection,
	$isParagraphNode,
	$isRangeSelection,
	$isRootNode,
	COMMAND_PRIORITY_EDITOR,
	COMMAND_PRIORITY_LOW,
	createCommand,
	KEY_ENTER_COMMAND,
	type LexicalCommand,
} from "lexical";
import { useEffect } from "react";
import {
	$createToggleContentNode,
	$createToggleNode,
	$createToggleTitleNode,
	$isToggleContentNode,
	$isToggleNode,
	$isToggleTitleNode,
	ToggleContentNode,
	ToggleNode,
} from "./toggle-node";

export const INSERT_TOGGLE_COMMAND: LexicalCommand<void> = createCommand(
	"INSERT_TOGGLE_COMMAND",
);

/** The space on the title's left that the arrow lives in. */
const ARROW_ZONE = 28;

/**
 * Toggles: the command that adds one, the arrow that opens and closes it, and
 * the rules that keep its two parts whole and let Enter walk out of it.
 */
export function TogglePlugin() {
	const [editor] = useLexicalComposerContext();
	useEffect(
		() =>
			mergeRegister(
				editor.registerCommand(
					INSERT_TOGGLE_COMMAND,
					() => {
						const selection = $getSelection();
						if (!$isRangeSelection(selection)) return false;
						const top = $findMatchingParent(
							selection.anchor.getNode(),
							(node) => $isRootNode(node.getParent()),
						);
						const toggle = $createToggleNode(true);
						const title = $createToggleTitleNode();
						const content = $createToggleContentNode();
						content.append($createParagraphNode());
						toggle.append(title, content);
						if (!top) return false;
						if ($isParagraphNode(top) && top.isEmpty()) top.replace(toggle);
						else top.insertAfter(toggle);
						title.selectStart();

						return true;
					},
					COMMAND_PRIORITY_EDITOR,
				),
				// Enter on an empty last line of the content steps out below the toggle.
				editor.registerCommand(
					KEY_ENTER_COMMAND,
					(event) => {
						const selection = $getSelection();
						if (!$isRangeSelection(selection) || !selection.isCollapsed())
							return false;
						const line = selection.anchor.getNode().getTopLevelElement();
						const node = selection.anchor.getNode();
						const paragraph = $isParagraphNode(node) ? node : node.getParent();
						if (!$isParagraphNode(paragraph) || !paragraph.isEmpty())
							return false;
						const content = paragraph.getParent();
						if (
							!$isToggleContentNode(content) ||
							paragraph.getNextSibling() !== null ||
							paragraph.getPreviousSibling() === null
						) {
							return false;
						}
						const toggle = content.getParent();
						if (!$isToggleNode(toggle) || !line) return false;
						event?.preventDefault();
						const next = $createParagraphNode();
						paragraph.remove();
						toggle.insertAfter(next);
						next.selectStart();

						return true;
					},
					COMMAND_PRIORITY_LOW,
				),
				// The two parts always exist, and the content is never without a line.
				editor.registerNodeTransform(ToggleNode, (node) => {
					const [first, second] = node.getChildren();
					if (!$isToggleTitleNode(first)) {
						const title = $createToggleTitleNode();
						if (first) first.insertBefore(title);
						else node.append(title);
					}
					if (!$isToggleContentNode(second)) {
						const content = $createToggleContentNode();
						content.append($createParagraphNode());
						node.append(content);
					}
				}),
				editor.registerNodeTransform(ToggleContentNode, (node) => {
					if (node.isEmpty()) node.append($createParagraphNode());
				}),
			),
		[editor],
	);

	// A press on the arrow, left of the title, opens or closes it.
	useEffect(() => {
		const root = editor.getRootElement();
		if (!root) return;
		const press = (event: MouseEvent) => {
			const title = (event.target as Element).closest(".note-toggle-title");
			if (!title || !root.contains(title)) return;
			const box = title.getBoundingClientRect();
			const rtl = getComputedStyle(title).direction === "rtl";
			const inside = rtl ? box.right - event.clientX : event.clientX - box.left;
			if (inside < 0 || inside > ARROW_ZONE) return;
			event.preventDefault();
			editor.update(() => {
				const node = $getNearestNodeFromDOMNode(title);
				const toggle = node?.getParent();
				if ($isToggleNode(toggle)) toggle.setOpen(!toggle.isOpen());
			});
		};
		root.addEventListener("mousedown", press);

		return () => root.removeEventListener("mousedown", press);
	}, [editor]);

	return null;
}
