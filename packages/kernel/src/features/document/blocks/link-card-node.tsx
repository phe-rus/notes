import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { ExternalLinkIcon } from "@passui/icons/external-link";
import { LinkIcon } from "@passui/icons/link";
import { Button, buttonVariants } from "@passui/react/button";
import { Input } from "@passui/react/input";
import { Text } from "@passui/react/text";
import {
	$getNodeByKey,
	createCommand,
	DecoratorNode,
	type LexicalCommand,
	type NodeKey,
	type SerializedLexicalNode,
	type Spread,
} from "lexical";
import { type ReactNode, useState } from "react";
import { useBlobUrl } from "../../../utils/blobs";
import {
	fetchLinkPreview,
	type LinkPreview,
} from "../../../utils/link-preview";
import { sanitizeUrl } from "../safe-url";

export type LinkCardPayload = { url: string };

type SerializedLinkCardNode = Spread<
	{
		url: string;
		title?: string;
		description?: string;
		site?: string;
		imageBlob?: string;
		imageMime?: string;
	},
	SerializedLexicalNode
>;

export const INSERT_LINK_CARD_COMMAND: LexicalCommand<LinkCardPayload> =
	createCommand("INSERT_LINK_CARD_COMMAND");

type Preview = Partial<Omit<LinkPreview, "imageBlob" | "imageMime">> & {
	imageBlob?: string | null;
	imageMime?: string | null;
};

/**
 * A link on its own line. It shows only what the address says until you ask
 * for its preview: then the page's title, description and picture are kept in
 * the note. Nothing is fetched while you write, so a link never tells anyone
 * you wrote it. With no address yet it is an empty card to paste one into.
 */
export class LinkCardNode extends DecoratorNode<ReactNode> {
	__url: string;
	__preview: Preview;

	static getType() {
		return "link-card";
	}

	static clone(node: LinkCardNode) {
		return new LinkCardNode(node.__url, node.__preview, node.__key);
	}

	static importJSON(json: SerializedLinkCardNode) {
		return new LinkCardNode(json.url, {
			title: json.title,
			description: json.description,
			site: json.site,
			imageBlob: json.imageBlob,
			imageMime: json.imageMime,
		});
	}

	constructor(url: string, preview: Preview = {}, key?: NodeKey) {
		super(key);
		this.__url = url;
		this.__preview = preview;
	}

	exportJSON(): SerializedLinkCardNode {
		const p = this.__preview;

		return {
			type: "link-card",
			version: 1,
			url: this.__url,
			...(p.title ? { title: p.title } : {}),
			...(p.description ? { description: p.description } : {}),
			...(p.site ? { site: p.site } : {}),
			...(p.imageBlob ? { imageBlob: p.imageBlob } : {}),
			...(p.imageMime ? { imageMime: p.imageMime } : {}),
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

	setUrl(url: string) {
		const self = this.getWritable();
		self.__url = url;

		return self;
	}

	setPreview(preview: Preview) {
		const self = this.getWritable();
		self.__preview = preview;

		return self;
	}

	getTextContent() {
		return this.__url;
	}

	decorate() {
		return (
			<LinkCard
				nodeKey={this.getKey()}
				url={this.__url}
				preview={this.__preview}
			/>
		);
	}
}

export function $isLinkCardNode(node: unknown): node is LinkCardNode {
	return node instanceof LinkCardNode;
}

/** Keeps a fetched preview on the card, if the card is still in the note. */
function useCardActions(nodeKey: string) {
	const [editor] = useLexicalComposerContext();

	return {
		setUrl: (url: string) =>
			editor.update(() => {
				const node = $getNodeByKey(nodeKey);
				if ($isLinkCardNode(node)) node.setUrl(url);
			}),
		keep: (preview: Preview) =>
			editor.update(() => {
				const node = $getNodeByKey(nodeKey);
				if ($isLinkCardNode(node)) node.setPreview(preview);
			}),
	};
}

function LinkCard({
	nodeKey,
	url,
	preview,
}: {
	nodeKey: string;
	url: string;
	preview: Preview;
}) {
	const { setUrl, keep } = useCardActions(nodeKey);
	const [state, setState] = useState<"idle" | "loading" | "failed">("idle");
	const [message, setMessage] = useState("");
	const [draft, setDraft] = useState("");
	const image = useBlobUrl(
		preview.imageBlob ?? "",
		preview.imageMime ?? "image/jpeg",
		"",
	);

	const load = async (address: string) => {
		setState("loading");
		try {
			keep(await fetchLinkPreview(address));
			setState("idle");
		} catch (error) {
			setMessage(error instanceof Error ? error.message : "No preview.");
			setState("failed");
		}
	};

	// Empty card: an address to paste. Enter makes the card and asks for its preview.
	if (!url) {
		const submit = () => {
			const address = /^https?:\/\//i.test(draft.trim())
				? draft.trim()
				: `https://${draft.trim()}`;
			if (!sanitizeUrl(address)) {
				setMessage("That is not a web address.");
				setState("failed");

				return;
			}
			setUrl(address);
			void load(address);
		};

		return (
			<div className="my-1 grid gap-1.5 rounded-xl border border-separator/60 bg-fill/25 p-3 font-sans">
				<div className="flex items-center gap-2">
					<LinkIcon className="size-4 shrink-0 text-accent-text" />
					<Input
						autoFocus
						value={draft}
						placeholder="Paste a link and press Enter"
						aria-label="Web address"
						className="min-w-0 flex-1"
						onChange={(event) => {
							setDraft(event.target.value);
							if (state === "failed") setState("idle");
						}}
						onKeyDown={(event) => {
							if (event.key === "Enter" && draft.trim()) {
								event.preventDefault();
								submit();
							}
						}}
					/>
				</div>
				{state === "failed" && (
					<Text as="span" size="caption" tone="secondary">
						{message}
					</Text>
				)}
			</div>
		);
	}

	const href = sanitizeUrl(url);
	if (!href) return null;
	const { hostname, pathname } = new URL(href);
	const path = pathname === "/" ? "" : pathname;
	const site = preview.site || hostname.replace(/^www\./, "");

	if (preview.title || preview.description || preview.imageBlob) {
		return (
			<a
				href={href}
				target="_blank"
				rel="noopener noreferrer"
				className="my-1 flex min-h-24 overflow-hidden rounded-xl font-sans border border-separator/60 bg-fill/25 text-left no-underline transition-colors hover:bg-fill/50"
			>
				<span className="flex min-w-0 flex-1 flex-col gap-1 p-3">
					{preview.title && (
						<Text
							as="span"
							size="footnote"
							weight="semibold"
							className="line-clamp-2 text-label"
						>
							{preview.title}
						</Text>
					)}
					{preview.description && (
						<Text
							as="span"
							size="caption"
							tone="secondary"
							className="line-clamp-2"
						>
							{preview.description}
						</Text>
					)}
					<span className="mt-auto flex items-center gap-1.5 pt-1 text-label-tertiary">
						<LinkIcon className="size-3 shrink-0" />
						<Text
							as="span"
							size="caption2"
							tone="tertiary"
							className="truncate"
						>
							{site}
						</Text>
					</span>
				</span>
				{image && (
					<img
						src={image}
						alt=""
						className="w-36 shrink-0 object-cover sm:w-44"
						draggable={false}
					/>
				)}
			</a>
		);
	}

	return (
		<div className="my-1 flex items-center gap-2 font-sans">
			<a
				href={href}
				target="_blank"
				rel="noopener noreferrer"
				className={buttonVariants({
					variant: "ghost",
					className:
						"flex h-auto! min-h-10 min-w-0 flex-1 items-center justify-start! gap-3! rounded-lg! border border-separator/50 bg-fill/25! px-3! py-2.5! text-left! font-normal! no-underline! hover:bg-fill/50!",
				})}
			>
				<LinkIcon className="size-4 shrink-0 text-accent-text" />
				<span className="flex min-w-0 flex-1 flex-col gap-0.5">
					<Text
						as="span"
						size="footnote"
						weight="medium"
						className="truncate text-label"
					>
						{site}
					</Text>
					{path && (
						<Text
							as="span"
							size="caption"
							tone="secondary"
							className="truncate"
						>
							{path}
						</Text>
					)}
				</span>
				<ExternalLinkIcon className="size-3.5 shrink-0 text-label-tertiary" />
			</a>
			<Button
				variant="ghost"
				size="xs"
				disabled={state === "loading"}
				title={
					state === "failed" ? message : "Show the page's title and picture"
				}
				// Keep the caret in the note while clicking.
				onMouseDown={(event) => event.preventDefault()}
				onClick={() => void load(url)}
			>
				{state === "loading"
					? "Loading…"
					: state === "failed"
						? "Retry"
						: "Preview"}
			</Button>
		</div>
	);
}
