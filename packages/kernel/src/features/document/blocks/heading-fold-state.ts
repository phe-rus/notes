import { $isHeadingNode } from "@lexical/rich-text";
import {
	$getSelection,
	$getState,
	$isRangeSelection,
	$setState,
	createCommand,
	createState,
} from "lexical";

/** Saved on the heading; both desktop arrows and the contextual tool use the same state. */
export const collapsedState = createState("collapsed", {
	parse: (value) => value === true,
});
export const TOGGLE_HEADING_FOLD_COMMAND = createCommand<void>();

export function $toggleHeadingFold() {
	const selection = $getSelection();
	if (!$isRangeSelection(selection)) return;
	const node = selection.anchor.getNode().getTopLevelElement();
	if (!$isHeadingNode(node) || node.getIndexWithinParent() === 0) return;
	const collapsed = $getState(node, collapsedState);
	$setState(node, collapsedState, !collapsed);
	if (!collapsed) node.selectEnd();
}
