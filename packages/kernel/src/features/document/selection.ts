import { $isCodeNode } from "@lexical/code";
import { $isLinkNode } from "@lexical/link";
import { $isListNode, ListNode } from "@lexical/list";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $isHeadingNode, $isQuoteNode } from "@lexical/rich-text";
import { TableCellNode } from "@lexical/table";
import { $getNearestNodeOfType, mergeRegister } from "@lexical/utils";
import {
	$getSelection,
	$getState,
	$isElementNode,
	$isRangeSelection,
	COMMAND_PRIORITY_LOW,
	type LexicalNode,
	SELECTION_CHANGE_COMMAND,
} from "lexical";
import { useEffect, useState } from "react";
import { collapsedState } from "./blocks/heading-fold-state";
import type { BlockType } from "./document";

export type SelectionState = {
	block: BlockType;
	inTable: boolean;
	bold: boolean;
	underline: boolean;
	italic: boolean;
	strikethrough: boolean;
	code: boolean;
	highlight: boolean;
	subscript: boolean;
	superscript: boolean;
	/** How the block is aligned; an unset block reads as left. */
	align: "left" | "center" | "right" | "justify";
	link: string | null;
	foldable: boolean;
	collapsed: boolean;
};

const INITIAL: SelectionState = {
	block: "body",
	inTable: false,
	bold: false,
	underline: false,
	italic: false,
	strikethrough: false,
	code: false,
	highlight: false,
	subscript: false,
	superscript: false,
	align: "left",
	link: null,
	foldable: false,
	collapsed: false,
};

function alignOf(element: LexicalNode): SelectionState["align"] {
	const format = $isElementNode(element) ? element.getFormatType() : "";

	return format === "center" || format === "right" || format === "justify"
		? format
		: "left";
}

function $read(): SelectionState | null {
	const selection = $getSelection();
	if (!$isRangeSelection(selection)) return null;
	const anchor = selection.anchor.getNode();
	const element =
		anchor.getKey() === "root" ? anchor : anchor.getTopLevelElementOrThrow();

	let block: BlockType = "body";
	if ($isListNode(element)) {
		const list = $getNearestNodeOfType(anchor, ListNode) ?? element;
		const type = list.getListType();
		block =
			type === "check" ? "check" : type === "number" ? "number" : "bullet";
	} else if ($isHeadingNode(element)) {
		const tag = element.getTag();
		const levels = {
			h1: "title",
			h2: "heading",
			h3: "subheading",
			h4: "heading4",
			h5: "heading5",
			h6: "heading6",
		} as const;
		block = levels[tag];
	} else if ($isQuoteNode(element)) {
		block = "quote";
	} else if ($isCodeNode(element)) {
		block = "code";
	}
	const parent = anchor.getParent();
	const link = $isLinkNode(parent) ? parent : null;

	return {
		block,
		inTable: Boolean($getNearestNodeOfType(anchor, TableCellNode)),
		bold: selection.hasFormat("bold"),
		italic: selection.hasFormat("italic"),
		underline: selection.hasFormat("underline"),
		strikethrough: selection.hasFormat("strikethrough"),
		code: selection.hasFormat("code"),
		highlight: selection.hasFormat("highlight"),
		subscript: selection.hasFormat("subscript"),
		superscript: selection.hasFormat("superscript"),
		align: alignOf(element),
		link: link ? link.getURL() : null,
		foldable: $isHeadingNode(element) && element.getIndexWithinParent() > 0,
		collapsed: $isHeadingNode(element) && $getState(element, collapsedState),
	};
}

/** The formatting at the caret, live, for the toolbar. */
export function useSelectionState() {
	const [editor] = useLexicalComposerContext();
	const [state, setState] = useState(INITIAL);

	useEffect(() => {
		const read = () => {
			const next = $read();
			if (!next) return;
			setState((now) =>
				(Object.keys(next) as Array<keyof SelectionState>).every(
					(key) => now[key] === next[key],
				)
					? now
					: next,
			);
		};

		return mergeRegister(
			editor.registerUpdateListener(({ editorState }) =>
				editorState.read(read),
			),
			editor.registerCommand(
				SELECTION_CHANGE_COMMAND,
				() => {
					read();

					return false;
				},
				COMMAND_PRIORITY_LOW,
			),
		);
	}, [editor]);

	return state;
}
