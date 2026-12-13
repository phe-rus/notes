/** A note body, read into plain blocks the reader can lay out without the editor. */
export type Run = {
	text: string;
	bold?: boolean;
	italic?: boolean;
	underline?: boolean;
	strike?: boolean;
	code?: boolean;
};

export type Block = {
	kind: "p" | "h1" | "h2" | "h3" | "quote" | "li" | "hr" | "image";
	runs: Run[];
	image?: string;
	alt?: string;
	highlights?: string[];
	/** For list items: the number to show, or 0 for a bullet. */
	number?: number;
};

type Node = {
	type?: string;
	text?: string;
	format?: number;
	tag?: string;
	listType?: string;
	children?: Node[];
};

function runsOf(node: Node, out: Run[] = []): Run[] {
	if (node.type === "linebreak") out.push({ text: "\n" });
	else if (typeof node.text === "string") {
		const f = node.format ?? 0;
		out.push({
			text: node.text,
			bold: !!(f & 1),
			italic: !!(f & 2),
			strike: !!(f & 4),
			underline: !!(f & 8),
			code: !!(f & 16),
		});
	} else for (const child of node.children ?? []) runsOf(child, out);
	return out;
}

function visit(node: Node, out: Block[]) {
	switch (node.type) {
		case "paragraph":
			out.push({ kind: "p", runs: runsOf(node) });
			return;
		case "heading": {
			const kind = node.tag === "h1" ? "h1" : node.tag === "h2" ? "h2" : "h3";
			out.push({ kind, runs: runsOf(node) });
			return;
		}
		case "quote":
			out.push({ kind: "quote", runs: runsOf(node) });
			return;
		case "horizontalrule":
			out.push({ kind: "hr", runs: [] });
			return;
		case "list": {
			const ordered = node.listType === "number";
			let n = 0;
			for (const item of node.children ?? []) {
				if (item.children?.some((c) => c.type === "list")) {
					for (const child of item.children) visit(child, out);
					continue;
				}
				n += 1;
				out.push({
					kind: "li",
					runs: runsOf(item),
					number: ordered ? n : 0,
				});
			}
			return;
		}
		default:
			if (node.children?.length) {
				for (const child of node.children) visit(child, out);
			} else if (typeof node.text === "string")
				out.push({ kind: "p", runs: runsOf(node) });
	}
}

export function blocksOf(body: string): Block[] {
	let root: Node | undefined;
	try {
		root = (JSON.parse(body) as { root?: Node }).root;
	} catch {
		root = undefined;
	}
	if (!root) {
		return body
			.split(/\n{2,}/)
			.map((text) => text.trim())
			.filter(Boolean)
			.map((text) => ({ kind: "p", runs: [{ text }] }));
	}
	const out: Block[] = [];
	for (const child of root.children ?? []) visit(child, out);
	// Empty paragraphs are only spacing in the editor.
	return out.filter(
		(b) => b.kind === "hr" || b.runs.some((r) => r.text.trim()),
	);
}
