import {
	createCommand,
	DecoratorNode,
	type LexicalCommand,
	type NodeKey,
	type SerializedLexicalNode,
	type Spread,
} from "lexical";
import type { ReactNode } from "react";
import { NoteImage } from "./note-image";

export type ImagePayload = {
	src: string;
	alt: string;
	blobId?: string;
	mime?: string;
	caption?: string;
	width?: number;
	aspectRatio?: number;
	/** "start" keeps a narrow picture at the left edge (a letterhead logo); otherwise centred. */
	align?: "start";
};

type SerializedImageNode = Spread<ImagePayload, SerializedLexicalNode>;

export const INSERT_IMAGE_COMMAND: LexicalCommand<ImagePayload> = createCommand(
	"INSERT_IMAGE_COMMAND",
);

export class ImageNode extends DecoratorNode<ReactNode> {
	__src: string;
	__alt: string;
	__blobId: string;
	__mime: string;
	__caption = "";
	__width = 100;
	__align: "start" | "" = "";

	static getType() {
		return "image";
	}
	static clone(node: ImageNode) {
		const copy = new ImageNode(
			node.__src,
			node.__alt,
			node.__blobId,
			node.__mime,
			node.__key,
		);
		copy.__caption = node.__caption;
		copy.__width = node.__width;
		copy.__align = node.__align;
		return copy;
	}
	static importJSON(json: SerializedImageNode) {
		const node = new ImageNode(
			json.src ?? "",
			json.alt ?? "",
			json.blobId ?? "",
			json.mime ?? "",
		);
		node.__caption = json.caption ?? "";
		node.__align = json.align === "start" ? "start" : "";
		node.__width = Number.isFinite(json.width)
			? Math.max(20, Math.min(100, json.width ?? 100))
			: 100;
		return node;
	}
	constructor(src: string, alt: string, blobId = "", mime = "", key?: NodeKey) {
		super(key);
		this.__src = src;
		this.__alt = alt;
		this.__blobId = blobId;
		this.__mime = mime;
	}
	setImage(payload: ImagePayload) {
		const node = this.getWritable();
		node.__src = payload.src;
		node.__alt = payload.alt;
		node.__blobId = payload.blobId ?? "";
		node.__mime = payload.mime ?? "";
	}
	setCaption(caption: string) {
		this.getWritable().__caption = caption;
	}
	setWidth(width: number) {
		this.getWritable().__width = Math.max(20, Math.min(100, width));
	}
	getTextContent() {
		return this.getLatest().__caption;
	}
	exportJSON(): SerializedImageNode {
		return {
			type: "image",
			version: 1,
			src: this.__src,
			alt: this.__alt,
			blobId: this.__blobId,
			mime: this.__mime,
			caption: this.__caption,
			width: this.__width,
			align: this.__align === "start" ? "start" : undefined,
		};
	}
	createDOM() {
		const element = document.createElement("div");
		element.className = "min-w-0";
		element.dataset.noteBlock = "image";
		return element;
	}
	updateDOM() {
		return false;
	}
	isInline() {
		return false;
	}
	decorate() {
		return (
			<NoteImage
				nodeKey={this.__key}
				src={this.__src}
				alt={this.__alt}
				blobId={this.__blobId}
				mime={this.__mime}
				caption={this.__caption}
				width={this.__width}
				align={this.__align === "start" ? "start" : undefined}
			/>
		);
	}
}
