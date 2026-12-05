import type { JSONContent } from "@tiptap/react";

/**
 * A note's `body` is a string in storage. A block note keeps its document there
 * as JSON; notes written before blocks hold plain text, which opens as
 * paragraphs and becomes JSON the first time it is saved.
 */
const EMPTY: JSONContent = { type: "doc", content: [{ type: "paragraph" }] };

/** The document a body holds. Plain text becomes one paragraph per line. */
export function documentOf(body: string): JSONContent {
	if (body.startsWith('{"type":"doc"')) {
		try {
			return JSON.parse(body) as JSONContent;
		} catch {
			// A damaged document falls through and opens as text, never as nothing.
		}
	}
	if (!body) return EMPTY;

	return {
		type: "doc",
		content: body.split("\n").map((line) => ({
			type: "paragraph",
			content: line ? [{ type: "text", text: line }] : undefined,
		})),
	};
}

export function bodyOf(doc: JSONContent) {
	return JSON.stringify(doc);
}

function collect(node: JSONContent, out: string[]) {
	if (node.type === "image") out.push("");
	if (node.text) out.push(node.text);
	for (const child of node.content ?? []) collect(child, out);
	// Block ends become a break so words from two blocks never run together.
	if (node.type !== "text" && node.type !== "doc") out.push("\n");
}

/** What a note says, as plain text: for previews, search and #tags. */
export function textOf(body: string) {
	if (!body.startsWith('{"type":"doc"')) return body;
	const out: string[] = [];
	collect(documentOf(body), out);

	return out
		.join("")
		.replace(/\n{2,}/g, "\n")
		.trim();
}
