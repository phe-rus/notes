import {
	createCommand,
	DecoratorNode,
	type LexicalCommand,
	type NodeKey,
	type SerializedLexicalNode,
	type Spread,
} from "lexical";
import type { ReactNode } from "react";

export type ImagePayload = { src: string; alt: string };

type SerializedImageNode = Spread<ImagePayload, SerializedLexicalNode>;

export const INSERT_IMAGE_COMMAND: LexicalCommand<ImagePayload> = createCommand(
	"INSERT_IMAGE_COMMAND",
);

/** A picture standing in the text on its own line. */
export class ImageNode extends DecoratorNode<ReactNode> {
	__src: string;
	__alt: string;

	static getType() {
		return "image";
	}

	static clone(node: ImageNode) {
		return new ImageNode(node.__src, node.__alt, node.__key);
	}

	static importJSON(json: SerializedImageNode) {
		return new ImageNode(json.src, json.alt);
	}

	constructor(src: string, alt: string, key?: NodeKey) {
		super(key);
		this.__src = src;
		this.__alt = alt;
	}

	exportJSON(): SerializedImageNode {
		return {
			type: "image",
			version: 1,
			src: this.__src,
			alt: this.__alt,
		};
	}

	createDOM() {
		return document.createElement("div");
	}

	updateDOM() {
		return false;
	}

	isInline() {
		return false;
	}

	decorate() {
		return (
			<img
				src={this.__src}
				alt={this.__alt}
				draggable={false}
				className="note-image"
			/>
		);
	}
}
