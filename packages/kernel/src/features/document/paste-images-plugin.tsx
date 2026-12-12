import { $generateNodesFromDOM } from "@lexical/html";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $dfs } from "@lexical/utils";
import { invoke, isTauri } from "@tauri-apps/api/core";
import {
	$getNodeByKey,
	$getSelection,
	$isElementNode,
	$isRangeSelection,
	$isTextNode,
	COMMAND_PRIORITY_LOW,
	type LexicalEditor,
	type LexicalNode,
	PASTE_COMMAND,
} from "lexical";
import { useEffect } from "react";
import { ImageGridNode } from "./blocks/image-grid-node";
import type { ImagePayload } from "./blocks/image-node";
import { sanitizeUrl } from "./safe-url";

const MARK = "⁣pasted-image:";
const MOST = 30;

type Kept = ImagePayload & { blobId: string; mime: string };

/** Picture bytes off the clipboard or out of a `data:` address, kept in the notebook, shrunk. */
async function keep(bytes: Uint8Array): Promise<Kept> {
	return invoke<Kept>("keep_image", bytes);
}

/** A picture a pasted page pointed to: copied here, so the note no longer depends on that site. */
async function copyFrom(src: string): Promise<Kept> {
	if (src.startsWith("data:"))
		return keep(new Uint8Array(await (await fetch(src)).arrayBuffer()));

	return invoke<Kept>("fetch_image", { url: src });
}

/** Fills each empty picture block as its copy arrives; a picture that cannot be copied takes its block away. */
function fill(editor: LexicalEditor, jobs: { key: string; src: string }[]) {
	for (const { key, src } of jobs) {
		copyFrom(src).then(
			(image) =>
				editor.update(() => {
					const node = $getNodeByKey(key);
					if (node instanceof ImageGridNode) node.setImages([image]);
				}),
			() =>
				editor.update(() => {
					const node = $getNodeByKey(key);
					if (node instanceof ImageGridNode) node.remove();
				}),
		);
	}
}

/**
 * Pictures on the clipboard become the note's own. A copied picture (a
 * screenshot, a file) is kept at once. A page pasted with pictures in it
 * keeps its words and structure, and each picture is downloaded, shrunk and
 * stored in the notebook, with an empty picture block holding its place
 * until the copy arrives. Pictures that cannot be fetched are dropped, never
 * left as a link to someone else's server.
 */
export function PasteImagesPlugin() {
	const [editor] = useLexicalComposerContext();

	useEffect(() => {
		if (!isTauri()) return;

		return editor.registerCommand(
			PASTE_COMMAND,
			(event) => {
				if (!(event instanceof ClipboardEvent)) return false;
				const data = event.clipboardData;
				if (!data) return false;

				const files = [...data.files].filter((file) =>
					file.type.startsWith("image/"),
				);
				if (files.length > 0) {
					event.preventDefault();
					const keys: string[] = [];
					const mine = files.slice(0, MOST);
					editor.update(
						() => {
							const selection = $getSelection();
							if (!$isRangeSelection(selection)) return;
							for (const _ of mine) {
								const node = new ImageGridNode([]);
								selection.insertNodes([node]);
								keys.push(node.getKey());
							}
						},
						{
							onUpdate: () =>
								mine.forEach(async (file, i) => {
									const key = keys[i] ?? "";
									try {
										const image = await keep(
											new Uint8Array(await file.arrayBuffer()),
										);
										editor.update(() => {
											const node = $getNodeByKey(key);
											if (node instanceof ImageGridNode)
												node.setImages([image]);
										});
									} catch {
										editor.update(() => $getNodeByKey(key)?.remove());
									}
								}),
						},
					);

					return true;
				}

				const html = data.getData("text/html");
				if (!html || !/<img[\s>]/i.test(html)) return false;
				const page = new DOMParser().parseFromString(html, "text/html");
				const found: string[] = [];
				for (const img of page.querySelectorAll("img")) {
					const src = img.getAttribute("src") ?? "";
					const ok =
						src.startsWith("data:image/") ||
						!!(/^https?:/i.test(src) && sanitizeUrl(src));
					if (ok && found.length < MOST) {
						img.replaceWith(page.createTextNode(`${MARK}${found.length}⁣`));
						found.push(src);
					} else img.remove();
				}
				if (found.length === 0) return false;
				event.preventDefault();

				const jobs: { key: string; src: string }[] = [];
				editor.update(
					() => {
						const selection = $getSelection();
						if (!$isRangeSelection(selection)) return;
						const made = $generateNodesFromDOM(editor, page);
						const out: LexicalNode[] = [];
						for (const node of made) {
							const after: ImageGridNode[] = [];
							for (const { node: inner } of $dfs(node)) {
								if (!$isTextNode(inner)) continue;
								const text = inner.getTextContent();
								if (!text.includes(MARK)) continue;
								for (const match of text.matchAll(
									new RegExp(`${MARK}(\\d+)⁣`, "g"),
								)) {
									const src = found[Number(match[1])];
									if (!src) continue;
									const grid = new ImageGridNode([]);
									after.push(grid);
									jobs.push({ key: grid.getKey(), src });
								}
								inner.setTextContent(
									text.replace(new RegExp(`${MARK}\\d+⁣`, "g"), ""),
								);
							}
							// A line that held only a picture is not left behind empty.
							const bare =
								$isElementNode(node) &&
								node.getTextContent() === "" &&
								after.length;
							if (!bare) out.push(node);
							out.push(...after);
						}
						// Blocks pasted at the end of a line that has words go below it, not into it.
						const top = selection.anchor.getNode().getTopLevelElement();
						const last = top?.getLastDescendant();
						const atEnd =
							selection.isCollapsed() &&
							!!top &&
							top.getTextContent() !== "" &&
							(!last ||
								(selection.anchor.getNode().is(last) &&
									selection.anchor.offset === last.getTextContentSize()));
						const first = out[0];
						if (
							atEnd &&
							top &&
							first &&
							!$isTextNode(first) &&
							!first.isInline()
						) {
							let at: LexicalNode = top;
							for (const node of out) {
								at.insertAfter(node);
								at = node;
							}
							at.selectEnd();
						} else selection.insertNodes(out);
					},
					{ onUpdate: () => fill(editor, jobs) },
				);

				return true;
			},
			COMMAND_PRIORITY_LOW,
		);
	}, [editor]);

	return null;
}
