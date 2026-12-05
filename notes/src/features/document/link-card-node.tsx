import { buttonVariants } from "@passui/react/button";
import { Text } from "@passui/react/text";
import {
	createCommand,
	DecoratorNode,
	type LexicalCommand,
	type NodeKey,
	type SerializedLexicalNode,
	type Spread,
} from "lexical";
import type { ReactNode } from "react";
import { sanitizeUrl } from "@/features/document/document";

export type LinkCardPayload = { url: string };

type SerializedLinkCardNode = Spread<LinkCardPayload, SerializedLexicalNode>;

export const INSERT_LINK_CARD_COMMAND: LexicalCommand<LinkCardPayload> =
	createCommand("INSERT_LINK_CARD_COMMAND");

/**
 * A link on its own line. It shows only what the address says: nothing is
 * fetched from the site, so writing a link never tells anyone you did.
 */
export class LinkCardNode extends DecoratorNode<ReactNode> {
	__url: string;

	static getType() {
		return "link-card";
	}

	static clone(node: LinkCardNode) {
		return new LinkCardNode(node.__url, node.__key);
	}

	static importJSON(json: SerializedLinkCardNode) {
		return new LinkCardNode(json.url);
	}

	constructor(url: string, key?: NodeKey) {
		super(key);
		this.__url = url;
	}

	exportJSON(): SerializedLinkCardNode {
		return { type: "link-card", version: 1, url: this.__url };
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

	getTextContent() {
		return this.__url;
	}

	decorate() {
		const href = sanitizeUrl(this.__url);
		if (!href) return null;
		const { hostname, pathname } = new URL(href);
		const path = pathname === "/" ? "" : pathname;

		return (
			<a
				href={href}
				target="_blank"
				rel="noopener noreferrer"
				className={buttonVariants({
					variant: "secondary",
					className:
						"my-1 h-auto w-full flex-col items-start gap-0 whitespace-normal py-2",
				})}
			>
				<Text as="span" size="subheadline" weight="medium">
					{hostname.replace(/^www\./, "")}
				</Text>
				<Text as="span" size="caption" tone="secondary" className="truncate">
					{hostname}
					{path}
				</Text>
			</a>
		);
	}
}
