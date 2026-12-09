import {
	$applyNodeReplacement,
	$getRoot,
	DecoratorNode,
	type LexicalNode,
	type NodeKey,
	type SerializedLexicalNode,
	type Spread,
} from "lexical";
import type { InkStroke } from "../ink/ink-model";

export type SerializedPenNode = Spread<
	{ strokes: InkStroke[] },
	SerializedLexicalNode
>;

/**
 * Everything written with the Pen over a note, kept as one hidden block at the
 * end of the document so it saves, undoes and syncs like the text does. It has
 * no place in the flow: the layer that draws it lives over the page.
 */
export class PenNode extends DecoratorNode<null> {
	__strokes: InkStroke[];

	static override getType(): string {
		return "pen-layer";
	}

	static override clone(node: PenNode): PenNode {
		return new PenNode(node.__strokes, node.__key);
	}

	static override importJSON(json: SerializedPenNode): PenNode {
		return $createPenNode(json.strokes);
	}

	constructor(strokes: InkStroke[] = [], key?: NodeKey) {
		super(key);
		this.__strokes = strokes;
	}

	override exportJSON(): SerializedPenNode {
		return {
			...super.exportJSON(),
			type: "pen-layer",
			version: 1,
			strokes: this.__strokes,
		};
	}

	override createDOM(): HTMLElement {
		const el = document.createElement("div");
		el.hidden = true;
		el.style.display = "none";

		return el;
	}

	override updateDOM(): false {
		return false;
	}

	override isInline(): false {
		return false;
	}

	override isKeyboardSelectable(): false {
		return false;
	}

	override getTextContent(): string {
		return "";
	}

	setStrokes(strokes: InkStroke[]): this {
		const writable = this.getWritable();
		writable.__strokes = strokes;

		return writable;
	}

	override decorate(): null {
		return null;
	}
}

export function $createPenNode(strokes: InkStroke[] = []): PenNode {
	return $applyNodeReplacement(new PenNode(strokes));
}

export function $isPenNode(
	node: LexicalNode | null | undefined,
): node is PenNode {
	return node instanceof PenNode;
}

/** The note's pen layer, if anything has been written. */
export function $getPenNode(): PenNode | null {
	for (const child of $getRoot().getChildren()) {
		if ($isPenNode(child)) return child;
	}

	return null;
}
