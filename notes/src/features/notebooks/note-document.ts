import type { JSONContent } from "@tiptap/react";

/**
 * A note's `body` is a string in storage. A block note keeps its document there
 * as JSON; notes written before blocks hold plain text, which opens as
 * paragraphs and becomes JSON the first time it is saved.
 */
/** What a note with no name is called. */
export const UNTITLED = "Untitled";

/** A new note starts on an empty Title line, with a paragraph under it. */
const FRESH: JSONContent = {
	type: "doc",
	content: [{ type: "heading", attrs: { level: 1 } }, { type: "paragraph" }],
};

/** The document a body holds. Plain text becomes one paragraph per line. */
export function documentOf(body: string): JSONContent {
	if (body.startsWith('{"type":"doc"')) {
		try {
			return JSON.parse(body) as JSONContent;
		} catch {
			// A damaged document falls through and opens as text, never as nothing.
		}
	}
	if (!body) return FRESH;

	// Text from before blocks: its first line was the title, so it becomes one.
	return {
		type: "doc",
		content: body.split("\n").map((line, index) => ({
			type: index === 0 ? "heading" : "paragraph",
			attrs: index === 0 ? { level: 1 } : undefined,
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
export function textOf(body: string, skipTitle = false) {
	if (!body.startsWith('{"type":"doc"')) {
		return skipTitle ? body.split("\n").slice(1).join("\n") : body;
	}
	const out: string[] = [];
	const blocks = documentOf(body).content ?? [];
	for (const block of skipTitle ? blocks.slice(1) : blocks) collect(block, out);

	return out
		.join("")
		.replace(/\n{2,}/g, "\n")
		.trim();
}

/** Apple Notes style: the first line with words in it is the note's name. */
export function titleOf(doc: JSONContent) {
	const lines: string[] = [];
	for (const block of doc.content ?? []) collect(block, lines);
	const first = lines
		.join("")
		.split("\n")
		.map((line) => line.trim())
		.find(Boolean);

	return (first ?? "").slice(0, 120) || UNTITLED;
}
