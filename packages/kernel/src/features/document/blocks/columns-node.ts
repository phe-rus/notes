import {
	type EditorConfig,
	ElementNode,
	type LexicalNode,
	type NodeKey,
	type SerializedElementNode,
	type Spread,
} from "lexical";

type SerializedColumnNode = Spread<{ width?: number }, SerializedElementNode>;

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

/**
 * One column: a page of its own inside the row, never without a line. Its
 * width is a share of the row (1 for an equal share); dragging the edge
 * between two columns trades share from one to the other.
 */
export class ColumnNode extends ElementNode {
	__width: number;

	static getType() {
		return "column";
	}

	static clone(node: ColumnNode) {
		return new ColumnNode(node.__width, node.__key);
	}

	static importJSON(json: SerializedColumnNode) {
		return $createColumnNode(json.width ?? 1).updateFromJSON(json);
	}

	constructor(width = 1, key?: NodeKey) {
		super(key);
		this.__width = width;
	}

	exportJSON(): SerializedColumnNode {
		return {
			...super.exportJSON(),
			...(this.__width !== 1 ? { width: this.__width } : {}),
		};
	}

	createDOM(_config: EditorConfig) {
		const element = document.createElement("div");
		element.className = "note-column";
		element.style.flexGrow = String(this.__width);

		return element;
	}

	updateDOM(prev: ColumnNode, dom: HTMLElement) {
		if (prev.__width !== this.__width)
			dom.style.flexGrow = String(this.__width);

		return false;
	}

	getWidth() {
		return this.getLatest().__width;
	}

	setWidth(width: number) {
		const self = this.getWritable();
		self.__width = width;

		return self;
	}

	isShadowRoot() {
		return true;
	}

	canIndent() {
		return false;
	}
}

export function $createColumnNode(width = 1) {
	return new ColumnNode(width);
}

export function $isColumnNode(
	node: LexicalNode | null | undefined,
): node is ColumnNode {
	return node instanceof ColumnNode;
}
