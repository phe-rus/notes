import {
	createCommand,
	DecoratorNode,
	type LexicalCommand,
	type LexicalNode,
	type NodeKey,
	type SerializedLexicalNode,
	type Spread,
} from "lexical";
import type { ReactNode } from "react";
import { emptyData, type SheetData, textOf } from "./sheet-model";
import { SheetView } from "./sheet-view";

type SerializedSheetNode = Spread<{ data?: SheetData }, SerializedLexicalNode>;

export const INSERT_SHEET_COMMAND: LexicalCommand<SheetData | undefined> =
	createCommand("INSERT_SHEET_COMMAND");

/** A spreadsheet in the page: sheets of cells with formulas, formats and several tabs. */
export class SheetNode extends DecoratorNode<ReactNode> {
	__data: SheetData;

	static getType() {
		return "sheet";
	}
	static clone(node: SheetNode) {
		return new SheetNode(node.__data, node.__key);
	}
	static importJSON(json: SerializedSheetNode) {
		return new SheetNode(json.data?.sheets?.length ? json.data : emptyData());
	}
	constructor(data: SheetData = emptyData(), key?: NodeKey) {
		super(key);
		this.__data = data;
	}
	exportJSON(): SerializedSheetNode {
		return { type: "sheet", version: 1, data: this.__data };
	}
	setData(data: SheetData) {
		this.getWritable().__data = data;
	}
	createDOM() {
		const element = document.createElement("div");
		element.className = "min-w-0";
		element.dataset.noteBlock = "sheet";

		return element;
	}
	updateDOM() {
		return false;
	}
	isInline() {
		return false;
	}
	/** What a search finds: every value typed in it. */
	getTextContent() {
		return textOf(this.getLatest().__data);
	}
	decorate() {
		return <SheetView nodeKey={this.__key} data={this.__data} />;
	}
}

export const $isSheetNode = (
	node: LexicalNode | null | undefined,
): node is SheetNode => node instanceof SheetNode;
