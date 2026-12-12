import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { DownloadIcon } from "@passui/icons/download";
import { FileIcon } from "@passui/icons/file";
import { PlayIcon } from "@passui/icons/play";
import { PlusSignIcon } from "@passui/icons/plus-sign";
import { TrashIcon } from "@passui/icons/trash";
import { Button } from "@passui/react/button";
import { Input } from "@passui/react/input";
import { Text } from "@passui/react/text";
import { invoke, isTauri } from "@tauri-apps/api/core";
import {
	$getNodeByKey,
	createCommand,
	DecoratorNode,
	type LexicalCommand,
	type LexicalNode,
	type NodeKey,
	type SerializedLexicalNode,
	type Spread,
} from "lexical";
import { type ReactNode, useState } from "react";
import { useBlobUrl } from "../../../utils/blobs";

/** A file kept in the note, a video played from the notebook, or a web page shown in place. */
export type FileKind = "file" | "video" | "embed";

export type FilePayload = {
	kind: FileKind;
	blobId: string;
	name: string;
	mime: string;
	size: number;
	/** The web address of an embed. */
	url: string;
};

type SerializedFileNode = Spread<FilePayload, SerializedLexicalNode>;

export const INSERT_FILE_COMMAND: LexicalCommand<{ kind: FileKind }> =
	createCommand("INSERT_FILE_COMMAND");

type Picked = { blobId: string; name: string; mime: string; size: number };

function sizeText(bytes: number) {
	if (bytes < 1024) return `${bytes} B`;
	if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;

	return `${(bytes / (1024 * 1024)).toFixed(bytes < 10 * 1024 * 1024 ? 1 : 0)} MB`;
}

/**
 * Where a web address can be shown in place, and how. Only these hosts are
 * ever framed (the app's content policy lists the same ones); anything else
 * stays a link.
 */
export function embedOf(
	address: string,
): { provider: string; src: string } | null {
	let url: URL;
	try {
		url = new URL(address.trim());
	} catch {
		return null;
	}
	if (url.protocol !== "https:") return null;
	const host = url.hostname.replace(/^www\./, "");
	if (host === "youtube.com" || host === "m.youtube.com") {
		const id =
			url.searchParams.get("v") ??
			url.pathname.match(/^\/(?:embed|shorts)\/([\w-]{6,})/)?.[1];

		return id && /^[\w-]{6,}$/.test(id)
			? {
					provider: "YouTube",
					src: `https://www.youtube-nocookie.com/embed/${id}`,
				}
			: null;
	}
	if (host === "youtu.be") {
		const id = url.pathname.slice(1);

		return /^[\w-]{6,}$/.test(id)
			? {
					provider: "YouTube",
					src: `https://www.youtube-nocookie.com/embed/${id}`,
				}
			: null;
	}
	if (host === "vimeo.com") {
		const id = url.pathname.match(/^\/(\d{5,})/)?.[1];

		return id
			? { provider: "Vimeo", src: `https://player.vimeo.com/video/${id}` }
			: null;
	}
	if (host === "open.spotify.com") {
		const part = url.pathname.match(
			/^\/(track|album|playlist|episode|show)\/(\w+)/,
		);

		return part
			? {
					provider: "Spotify",
					src: `https://open.spotify.com/embed/${part[1]}/${part[2]}`,
				}
			: null;
	}
	if (host === "google.com" && url.pathname.startsWith("/maps/embed"))
		return { provider: "Google Maps", src: url.toString() };

	return null;
}

function FileBlock({
	nodeKey,
	kind,
	blobId,
	name,
	mime,
	size,
	url,
}: FilePayload & { nodeKey: NodeKey }) {
	const [editor] = useLexicalComposerContext();
	const media = useBlobUrl(kind === "video" ? blobId : "", mime, "");
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");
	const [address, setAddress] = useState("");
	const [playing, setPlaying] = useState(false);
	const change = (run: (node: FileNode) => void) =>
		editor.update(() => {
			const node = $getNodeByKey(nodeKey);
			if (node instanceof FileNode) run(node);
		});
	const remove = () => change((node) => node.remove());

	const choose = async () => {
		if (busy || !isTauri()) return;
		setBusy(true);
		setError("");
		try {
			const picked = await invoke<Picked | null>("pick_file", {
				videoOnly: kind === "video",
			});
			if (picked) change((node) => node.setFile(picked));
		} catch (cause) {
			setError(
				String(cause).includes("TooLarge")
					? "That file is too large (the limit is 256 MB)."
					: "Could not add this file.",
			);
		} finally {
			setBusy(false);
		}
	};

	const frame = kind === "embed" ? embedOf(url) : null;
	const filled = kind === "embed" ? !!url : !!blobId;

	return (
		<div
			contentEditable={false}
			className="group/file relative my-2 font-sans select-none"
		>
			{!filled ? (
				kind === "embed" ? (
					<form
						className="flex items-center gap-2"
						onSubmit={(event) => {
							event.preventDefault();
							if (!embedOf(address)) {
								setError(
									"This page can't be shown here. YouTube, Vimeo, Spotify and Google Maps links work.",
								);
								return;
							}
							change((node) => node.setUrl(address.trim()));
						}}
					>
						<Input
							aria-label="Web address to show"
							placeholder="Paste a YouTube, Vimeo, Spotify or Maps link"
							value={address}
							onChange={(event) => {
								setAddress(event.target.value);
								setError("");
							}}
						/>
						<Button type="submit" variant="secondary" size="sm">
							Embed
						</Button>
					</form>
				) : (
					<Button
						variant="ghost"
						disabled={busy}
						className="h-24! w-full rounded-md! border border-dashed border-separator text-footnote font-normal text-label-secondary"
						onClick={() => void choose()}
					>
						<PlusSignIcon className="size-4" />
						{busy ? "Adding…" : kind === "video" ? "Add video" : "Add file"}
					</Button>
				)
			) : kind === "video" ? (
				// biome-ignore lint/a11y/useMediaCaption: a person's own video; captions are not something we have
				<video
					src={media}
					controls
					preload="metadata"
					className="w-full rounded-lg bg-fill"
				/>
			) : kind === "embed" ? (
				playing && frame ? (
					<iframe
						title={frame.provider}
						src={frame.src}
						className="aspect-video w-full rounded-lg border-0 bg-fill"
						allow="encrypted-media; picture-in-picture; fullscreen"
						allowFullScreen
						referrerPolicy="strict-origin-when-cross-origin"
					/>
				) : (
					<div className="flex items-center gap-3 rounded-xl bg-fill p-3">
						<Button
							variant="secondary"
							size="icon-sm"
							aria-label={`Show ${frame?.provider ?? "the page"}`}
							disabled={!frame}
							onClick={() => setPlaying(true)}
						>
							<PlayIcon />
						</Button>
						<div className="grid min-w-0 flex-1">
							<Text as="span" size="footnote" weight="semibold" truncate>
								{frame?.provider ?? "Web page"}
							</Text>
							<Text as="span" size="caption" tone="secondary" truncate>
								{frame
									? "Nothing loads until you press play"
									: "This page can't be shown here"}
							</Text>
						</div>
					</div>
				)
			) : (
				<div className="flex items-center gap-3 rounded-xl bg-fill p-3">
					<FileIcon className="size-6 shrink-0 text-label-secondary" />
					<div className="grid min-w-0 flex-1">
						<Text as="span" size="footnote" weight="semibold" truncate>
							{name}
						</Text>
						<Text as="span" size="caption" tone="secondary">
							{sizeText(size)}
						</Text>
					</div>
					<Button
						variant="secondary"
						size="sm"
						onClick={() =>
							void invoke("save_file_as", { id: blobId, name }).catch(() =>
								setError("Could not save this file."),
							)
						}
					>
						<DownloadIcon />
						Save
					</Button>
				</div>
			)}
			{filled && (
				<Button
					variant="ghost"
					size="icon-sm"
					aria-label="Remove"
					className="absolute end-1 top-1 size-6! bg-paper/90 opacity-0 transition-opacity group-hover/file:opacity-100 focus-visible:opacity-100"
					onClick={remove}
				>
					<TrashIcon className="size-3.5" />
				</Button>
			)}
			{error && (
				<Text as="p" size="caption" tone="danger" className="mt-1">
					{error}
				</Text>
			)}
		</div>
	);
}

export class FileNode extends DecoratorNode<ReactNode> {
	__kind: FileKind;
	__blobId: string;
	__name: string;
	__mime: string;
	__size: number;
	__url: string;

	static getType() {
		return "file-attachment";
	}

	static clone(node: FileNode) {
		const copy = new FileNode(node.__kind, node.__key);
		copy.__blobId = node.__blobId;
		copy.__name = node.__name;
		copy.__mime = node.__mime;
		copy.__size = node.__size;
		copy.__url = node.__url;

		return copy;
	}

	static importJSON(json: SerializedFileNode) {
		const node = new FileNode(json.kind ?? "file");
		node.__blobId = json.blobId ?? "";
		node.__name = json.name ?? "";
		node.__mime = json.mime ?? "";
		node.__size = json.size ?? 0;
		node.__url = json.url ?? "";

		return node;
	}

	constructor(kind: FileKind = "file", key?: NodeKey) {
		super(key);
		this.__kind = kind;
		this.__blobId = "";
		this.__name = "";
		this.__mime = "";
		this.__size = 0;
		this.__url = "";
	}

	exportJSON(): SerializedFileNode {
		return {
			type: "file-attachment",
			version: 1,
			kind: this.__kind,
			blobId: this.__blobId,
			name: this.__name,
			mime: this.__mime,
			size: this.__size,
			url: this.__url,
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

	getTextContent() {
		return this.__kind === "embed" ? this.__url : this.__name;
	}

	setFile(picked: Picked) {
		const writable = this.getWritable();
		writable.__blobId = picked.blobId;
		writable.__name = picked.name;
		writable.__mime = picked.mime;
		writable.__size = picked.size;

		return writable;
	}

	setUrl(url: string) {
		const writable = this.getWritable();
		writable.__url = url;

		return writable;
	}

	decorate() {
		return (
			<FileBlock
				nodeKey={this.getKey()}
				kind={this.__kind}
				blobId={this.__blobId}
				name={this.__name}
				mime={this.__mime}
				size={this.__size}
				url={this.__url}
			/>
		);
	}
}

export function $isFileNode(
	node: LexicalNode | null | undefined,
): node is FileNode {
	return node instanceof FileNode;
}
