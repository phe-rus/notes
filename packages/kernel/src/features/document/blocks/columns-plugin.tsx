import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $findMatchingParent, mergeRegister } from "@lexical/utils";
import {
	$createParagraphNode,
	$getSelection,
	$isParagraphNode,
	$isRangeSelection,
	$isRootNode,
	COMMAND_PRIORITY_EDITOR,
	COMMAND_PRIORITY_LOW,
	createCommand,
	KEY_BACKSPACE_COMMAND,
	KEY_ENTER_COMMAND,
	type LexicalCommand,
} from "lexical";
import { useEffect } from "react";
import {
	$createColumnNode,
	$createColumnsNode,
	$isColumnNode,
	$isColumnsNode,
	ColumnNode,
	ColumnsNode,
} from "./columns-node";

export const INSERT_COLUMNS_COMMAND: LexicalCommand<{ count: number }> =
	createCommand("INSERT_COLUMNS_COMMAND");

/**
 * Columns: the command that adds a row of two or three, and the rules that
 * keep it whole. A column is never empty; a row left with one column becomes
 * plain blocks again; Backspace in an empty column takes the column away; and
 * Enter on an empty last line of the last column steps out below the row.
 */
export function ColumnsPlugin() {
	const [editor] = useLexicalComposerContext();
	useEffect(
		() =>
			mergeRegister(
				editor.registerCommand(
					INSERT_COLUMNS_COMMAND,
					({ count }) => {
						const selection = $getSelection();
						if (!$isRangeSelection(selection)) return false;
						const top = $findMatchingParent(
							selection.anchor.getNode(),
							(node) => $isRootNode(node.getParent()),
						);
						if (!top) return false;
						const row = $createColumnsNode();
						for (let i = 0; i < count; i++) {
							const column = $createColumnNode();
							column.append($createParagraphNode());
							row.append(column);
						}
						if ($isParagraphNode(top) && top.isEmpty()) top.replace(row);
						else top.insertAfter(row);
						if (!row.getNextSibling()) row.insertAfter($createParagraphNode());
						row.getFirstChild<ColumnNode>()?.selectStart();

						return true;
					},
					COMMAND_PRIORITY_EDITOR,
				),
				// Enter on an empty last line of the last column steps out below.
				editor.registerCommand(
					KEY_ENTER_COMMAND,
					(event) => {
						const selection = $getSelection();
						if (!$isRangeSelection(selection) || !selection.isCollapsed())
							return false;
						const paragraph = selection.anchor.getNode();
						const line = $isParagraphNode(paragraph)
							? paragraph
							: paragraph.getParent();
						if (!$isParagraphNode(line) || !line.isEmpty()) return false;
						const column = line.getParent();
						if (
							!$isColumnNode(column) ||
							line.getNextSibling() !== null ||
							line.getPreviousSibling() === null ||
							column.getNextSibling() !== null
						)
							return false;
						const row = column.getParent();
						if (!$isColumnsNode(row)) return false;
						event?.preventDefault();
						const next = $createParagraphNode();
						line.remove();
						row.insertAfter(next);
						next.selectStart();

						return true;
					},
					COMMAND_PRIORITY_LOW,
				),
				// Backspace in a column that has only an empty line removes the column.
				editor.registerCommand(
					KEY_BACKSPACE_COMMAND,
					(event) => {
						const selection = $getSelection();
						if (!$isRangeSelection(selection) || !selection.isCollapsed())
							return false;
						const node = selection.anchor.getNode();
						const line = $isParagraphNode(node) ? node : node.getParent();
						if (!$isParagraphNode(line) || !line.isEmpty()) return false;
						const column = line.getParent();
						if (!$isColumnNode(column) || column.getChildrenSize() !== 1)
							return false;
						const row = column.getParent();
						if (!$isColumnsNode(row)) return false;
						event?.preventDefault();
						const before = column.getPreviousSibling() ?? column.getNextSibling();
						column.remove();
						if ($isColumnNode(before)) before.selectEnd();

						return true;
					},
					COMMAND_PRIORITY_LOW,
				),
				editor.registerNodeTransform(ColumnNode, (node) => {
					if (node.isEmpty()) node.append($createParagraphNode());
					// A column only lives in a row.
					if (!$isColumnsNode(node.getParent())) {
						const parent = node.getParent();
						for (const child of node.getChildren()) {
							if (parent) node.insertBefore(child);
						}
						node.remove();
					}
				}),
				editor.registerNodeTransform(ColumnsNode, (node) => {
					const kids = node.getChildren();
					const loose = kids.filter((kid) => !$isColumnNode(kid));
					for (const kid of loose) {
						const column = $createColumnNode();
						kid.insertBefore(column);
						column.append(kid);
					}
					const columns = node.getChildren();
					// Alone, a column is just blocks; none, and the row is gone.
					if (columns.length === 0) node.remove();
					else if (columns.length === 1) {
						const [only] = columns;
						if ($isColumnNode(only)) {
							for (const child of only.getChildren()) node.insertBefore(child);
						}
						node.remove();
					}
				}),
			),
		[editor],
	);

	return null;
}
