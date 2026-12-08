import {
	createCommand,
	DecoratorNode,
	type LexicalCommand,
	type NodeKey,
	type SerializedLexicalNode,
	type Spread,
} from "lexical";
import { createElement, type ReactNode } from "react";
import type { GalleryLayout } from "./gallery-layout";
import { ImageGallery } from "./image-gallery";
import type { ImagePayload } from "./image-node";

type SerializedImageGrid = Spread<
	{
		images?: ImagePayload[];
		children?: ImagePayload[];
		layout?: GalleryLayout;
		columns?: number;
		width?: number;
	},
	SerializedLexicalNode
>;
export const INSERT_IMAGE_GRID_COMMAND: LexicalCommand<ImagePayload[]> =
	createCommand("INSERT_IMAGE_GRID_COMMAND");

export class ImageGridNode extends DecoratorNode<ReactNode> {
	__width = 100;
	__images: ImagePayload[];
	__layout: GalleryLayout;
	static getType() {
		return "image-grid";
	}
	static clone(node: ImageGridNode) {
		const copy = new ImageGridNode(node.__images, node.__layout, node.__key);
		copy.__width = node.__width;
		return copy;
	}
	static importJSON(json: SerializedImageGrid) {
		const node = new ImageGridNode(
			json.images ?? json.children ?? [],
			json.layout ?? (json.children ? "justified" : "single"),
		);
		node.__width = Number.isFinite(json.width)
			? Math.max(20, Math.min(100, json.width ?? 100))
			: 100;
		return node;
	}
	constructor(
		images: ImagePayload[] = [],
		layout: GalleryLayout = "single",
		key?: NodeKey,
	) {
		super(key);
		this.__images = images;
		this.__layout = layout;
	}
	setWidth(width: number) {
		this.getWritable().__width = Math.max(20, Math.min(100, width));
	}
	setImages(images: ImagePayload[]) {
		this.getWritable().__images = images;
	}
	setLayout(layout: GalleryLayout) {
		this.getWritable().__layout = layout;
	}
	getTextContent() {
		return this.getLatest()
			.__images.map((image) => image.caption ?? "")
			.join("\n");
	}
	exportJSON(): SerializedImageGrid {
		return {
			type: "image-grid",
			version: 2,
			images: this.__images,
			layout: this.__layout,
			width: this.__width,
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
		return createElement(ImageGallery, {
			nodeKey: this.__key,
			images: this.__images,
			layout: this.__layout,
			width: this.__width,
		});
	}
}
