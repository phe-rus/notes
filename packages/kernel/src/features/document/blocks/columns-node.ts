import {
	type EditorConfig,
	ElementNode,
	type LexicalNode,
	type SerializedElementNode,
} from "lexical";

/**
 * Blocks side by side (Notion's columns). It holds two or three columns, and
 * each column holds any blocks of its own.
 */
export class ColumnsNode extends ElementNode {
	static getType() {
		return "columns";
	}

	static clone(node: ColumnsNode) {
		return new ColumnsNode(node.__key);
	}

	static importJSON(json: SerializedElementNode) {
		return $createColumnsNode().updateFromJSON(json);
	}

	createDOM(_config: EditorConfig) {
		const element = document.createElement("div");
		element.className = "note-columns";

		return element;
	}

	updateDOM() {
		return false;
	}

	canIndent() {
		return false;
	}

	canBeEmpty() {
		return false;
	}
}

export function $createColumnsNode() {
	return new ColumnsNode();
}

export function $isColumnsNode(
	node: LexicalNode | null | undefined,
): node is ColumnsNode {
	return node instanceof ColumnsNode;
}

/** One column: a page of its own inside the row, never without a line. */
export class ColumnNode extends ElementNode {
	static getType() {
		return "column";
	}

	static clone(node: ColumnNode) {
		return new ColumnNode(node.__key);
	}

	static importJSON(json: SerializedElementNode) {
		return $createColumnNode().updateFromJSON(json);
	}

	createDOM(_config: EditorConfig) {
		const element = document.createElement("div");
		element.className = "note-column";

		return element;
	}

	updateDOM() {
		return false;
	}

	isShadowRoot() {
		return true;
	}

	canIndent() {
		return false;
	}
}

export function $createColumnNode() {
	return new ColumnNode();
}

export function $isColumnNode(
	node: LexicalNode | null | undefined,
): node is ColumnNode {
	return node instanceof ColumnNode;
}
