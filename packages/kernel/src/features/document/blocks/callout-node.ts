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

export type CalloutTone = "note" | "tip" | "warning";

type SerializedCalloutNode = Spread<
	{ tone: CalloutTone },
	SerializedElementNode
>;

/** A shaded block with a mark, for the thing a reader must not miss (Notion's callout, Apple's block quote with weight). */
export class CalloutNode extends ElementNode {
	__tone: CalloutTone;

	static getType() {
		return "callout";
	}

	static clone(node: CalloutNode) {
		return new CalloutNode(node.__tone, node.__key);
	}

	static importJSON(json: SerializedCalloutNode) {
		return $createCalloutNode(json.tone).updateFromJSON(json);
	}

	constructor(tone: CalloutTone = "note", key?: NodeKey) {
		super(key);
		this.__tone = tone;
	}

	exportJSON(): SerializedCalloutNode {
		return { ...super.exportJSON(), tone: this.__tone };
	}

	createDOM(_config: EditorConfig) {
		const element = document.createElement("div");
		element.className = "callout";
		element.dataset.tone = this.__tone;

		return element;
	}

	updateDOM(prev: CalloutNode, dom: HTMLElement) {
		if (prev.__tone !== this.__tone) dom.dataset.tone = this.__tone;

		return false;
	}

	getTone() {
		return this.getLatest().__tone;
	}

	setTone(tone: CalloutTone) {
		const self = this.getWritable();
		self.__tone = tone;

		return self;
	}

	/** Enter leaves the callout for a new paragraph; Shift+Enter adds a line inside. */
	insertNewAfter(
		_selection: RangeSelection,
		restoreSelection = true,
	): ParagraphNode {
		const paragraph = $createParagraphNode();
		this.insertAfter(paragraph, restoreSelection);

		return paragraph;
	}

	collapseAtStart() {
		const paragraph = $createParagraphNode();
		for (const child of this.getChildren()) paragraph.append(child);
		this.replace(paragraph);

		return true;
	}

	canBeEmpty() {
		return false;
	}

	isShadowRoot() {
		return false;
	}
}

export function $createCalloutNode(tone: CalloutTone = "note") {
	return new CalloutNode(tone);
}

export function $isCalloutNode(node: LexicalNode | null | undefined) {
	return node instanceof CalloutNode;
}
