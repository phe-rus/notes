import {
	$createParagraphNode,
	type EditorConfig,
	ElementNode,
	type LexicalNode,
	type NodeKey,
	type ParagraphNode,
	type RangeSelection,
	type SerializedElementNode,
	type Spread,
} from "lexical";

type SerializedToggleNode = Spread<{ open: boolean }, SerializedElementNode>;

/**
 * A line that hides or shows what is under it (Notion's toggle). It always
 * holds two things: the title line, and the content that folds away.
 */
export class ToggleNode extends ElementNode {
	__open: boolean;

	static getType() {
		return "toggle";
	}

	static clone(node: ToggleNode) {
		return new ToggleNode(node.__open, node.__key);
	}

	static importJSON(json: SerializedToggleNode) {
		return $createToggleNode(json.open ?? true).updateFromJSON(json);
	}

	constructor(open = true, key?: NodeKey) {
		super(key);
		this.__open = open;
	}

	exportJSON(): SerializedToggleNode {
		return { ...super.exportJSON(), open: this.__open };
	}

	createDOM(_config: EditorConfig) {
		const element = document.createElement("div");
		element.className = "note-toggle";
		element.dataset.open = String(this.__open);

		return element;
	}

	updateDOM(prev: ToggleNode, dom: HTMLElement) {
		if (prev.__open !== this.__open) dom.dataset.open = String(this.__open);

		return false;
	}

	isOpen() {
		return this.getLatest().__open;
	}

	setOpen(open: boolean) {
		const self = this.getWritable();
		self.__open = open;

		return self;
	}

	canIndent() {
		return false;
	}

	canBeEmpty() {
		return false;
	}
}

export function $createToggleNode(open = true) {
	return new ToggleNode(open);
}

export function $isToggleNode(
	node: LexicalNode | null | undefined,
): node is ToggleNode {
	return node instanceof ToggleNode;
}

/** The line you write the toggle's name on. */
export class ToggleTitleNode extends ElementNode {
	static getType() {
		return "toggle-title";
	}

	static clone(node: ToggleTitleNode) {
		return new ToggleTitleNode(node.__key);
	}

	static importJSON(json: SerializedElementNode) {
		return $createToggleTitleNode().updateFromJSON(json);
	}

	createDOM(_config: EditorConfig) {
		const element = document.createElement("div");
		element.className = "note-toggle-title";

		return element;
	}

	updateDOM() {
		return false;
	}

	canIndent() {
		return false;
	}

	/** Enter goes into the content when it is open, and past the toggle when it is closed. */
	insertNewAfter(
		_selection: RangeSelection,
		restoreSelection = true,
	): ParagraphNode {
		const container = this.getParentOrThrow();
		const paragraph = $createParagraphNode();
		const content = this.getNextSibling();
		if ($isToggleNode(container) && container.isOpen() && content) {
			if ($isToggleContentNode(content)) {
				content.splice(0, 0, [paragraph]);
				if (restoreSelection) paragraph.selectStart();

				return paragraph;
			}
		}
		container.insertAfter(paragraph, restoreSelection);

		return paragraph;
	}
}

export function $createToggleTitleNode() {
	return new ToggleTitleNode();
}

export function $isToggleTitleNode(
	node: LexicalNode | null | undefined,
): node is ToggleTitleNode {
	return node instanceof ToggleTitleNode;
}

/** What folds away: any blocks, at least one line. */
export class ToggleContentNode extends ElementNode {
	static getType() {
		return "toggle-content";
	}

	static clone(node: ToggleContentNode) {
		return new ToggleContentNode(node.__key);
	}

	static importJSON(json: SerializedElementNode) {
		return $createToggleContentNode().updateFromJSON(json);
	}

	createDOM(_config: EditorConfig) {
		const element = document.createElement("div");
		element.className = "note-toggle-content";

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

export function $createToggleContentNode() {
	return new ToggleContentNode();
}

export function $isToggleContentNode(
	node: LexicalNode | null | undefined,
): node is ToggleContentNode {
	return node instanceof ToggleContentNode;
}
