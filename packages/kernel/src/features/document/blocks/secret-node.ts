import {
	$applyNodeReplacement,
	type EditorConfig,
	type LexicalNode,
	type NodeKey,
	type SerializedTextNode,
	TextNode,
} from "lexical";

/**
 * Text that stays hidden (dots) until it is clicked: a password, a PIN, a card code. It is a text
 * node in every other way, so it can be typed into, copied and moved. The note's saved plain text
 * keeps dots in its place, so a search, a card or the readable file never holds the real value.
 */
export class SecretNode extends TextNode {
	static getType() {
		return "secret";
	}
	static clone(node: SecretNode) {
		return new SecretNode(node.__text, node.__key);
	}
	static importJSON(json: SerializedTextNode) {
		return $createSecretNode(json.text).updateFromJSON(json);
	}
	constructor(text: string, key?: NodeKey) {
		super(text, key);
	}
	exportJSON(): SerializedTextNode {
		return { ...super.exportJSON(), type: "secret" };
	}
	createDOM(config: EditorConfig) {
		const element = super.createDOM(config);
		element.dataset.secret = "";
		element.title = "Hidden. Click to show.";

		return element;
	}
	/** A hidden value never joins a word next to it, so a hashtag or link never grows over it. */
	isUnmergeable() {
		return true;
	}
}

export const $createSecretNode = (text: string) =>
	$applyNodeReplacement(new SecretNode(text));

export const $isSecretNode = (
	node: LexicalNode | null | undefined,
): node is SecretNode => node instanceof SecretNode;
