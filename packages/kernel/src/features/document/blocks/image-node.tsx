import {
	createCommand,
	DecoratorNode,
	type LexicalCommand,
	type NodeKey,
	type SerializedLexicalNode,
	type Spread,
} from "lexical";
import type { ReactNode } from "react";
import { useBlobUrl } from "../../../utils/blobs";

/** `blobId` names the file in the notebook; `src` is only for pictures a note still carries itself. */
export type ImagePayload = {
	src: string;
	alt: string;
	blobId?: string;
	mime?: string;
};

type SerializedImageNode = Spread<ImagePayload, SerializedLexicalNode>;

export const INSERT_IMAGE_COMMAND: LexicalCommand<ImagePayload> = createCommand(
	"INSERT_IMAGE_COMMAND",
);

function NoteImage({ src, alt, blobId = "", mime = "" }: ImagePayload) {
	const url = useBlobUrl(blobId, mime, src);

	return (
		<img
			src={url || undefined}
			alt={alt}
			draggable={false}
			className="my-1 block max-w-full rounded-[0.875rem]"
		/>
	);
}

/** A picture standing in the text on its own line. */
export class ImageNode extends DecoratorNode<ReactNode> {
	__src: string;
	__alt: string;
	__blobId: string;
	__mime: string;

	static getType() {
		return "image";
	}

	static clone(node: ImageNode) {
		return new ImageNode(
			node.__src,
			node.__alt,
			node.__blobId,
			node.__mime,
			node.__key,
		);
	}

	static importJSON(json: SerializedImageNode) {
		return new ImageNode(
			json.src ?? "",
			json.alt,
			json.blobId ?? "",
			json.mime ?? "",
		);
	}

	constructor(src: string, alt: string, blobId = "", mime = "", key?: NodeKey) {
		super(key);
		this.__src = src;
		this.__alt = alt;
		this.__blobId = blobId;
		this.__mime = mime;
	}

	exportJSON(): SerializedImageNode {
		return {
			type: "image",
			version: 1,
			src: this.__src,
			alt: this.__alt,
			blobId: this.__blobId,
			mime: this.__mime,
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
			<NoteImage
				src={this.__src}
				alt={this.__alt}
				blobId={this.__blobId}
				mime={this.__mime}
			/>
		);
	}
}
