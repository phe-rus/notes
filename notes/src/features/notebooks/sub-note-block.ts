import type { QueryClient } from "@tanstack/react-query";
import { artifactBodyQueryOptions } from "@/features/notebooks/notebook";
import { notePageAppenders } from "./note-lifecycle";

const text = (value: string) => ({
	type: "text",
	text: value,
	detail: 0,
	format: 0,
	mode: "normal",
	style: "",
	version: 1,
});

/** The words of a saved body, one line per top-level block: a note's name follows the first line of this text. */
function plainOf(blocks: unknown[]): string {
	const words = (node: unknown): string => {
		const n = node as { text?: string; children?: unknown[] };
		if (typeof n.text === "string") return n.text;
		return (n.children ?? []).map(words).join("");
	};
	return blocks
		.map(words)
		.filter((line) => line.length > 0)
		.join("\n");
}

/**
 * Puts a sub-note's block at the end of its parent's body, as Notion does: the
 * sub-note is an ordinary note, and this block is only where it shows on the page.
 * An open page takes it through its editor; a closed one has its saved body edited.
 */
export async function addSubnoteBlock(
	queryClient: QueryClient,
	parent: { id: string; name: string },
	childId: string,
	save: (args: { id: string; body: string; text: string }) => Promise<unknown>,
) {
	const open = notePageAppenders.get(parent.id);
	if (open) {
		open(childId);
		return;
	}
	const block = {
		type: "note-reference",
		version: 1,
		targetId: childId,
		mode: "page",
	};
	const body = await queryClient.fetchQuery({
		...artifactBodyQueryOptions(parent.id),
		staleTime: 0,
	});
	let json: { root: { children: unknown[]; [key: string]: unknown } };
	try {
		json = JSON.parse(body);
		if (!Array.isArray(json.root.children)) throw new Error("shape");
	} catch {
		json = {
			root: {
				children: [
					{
						type: "heading",
						tag: "h1",
						version: 1,
						direction: "ltr",
						format: "",
						indent: 0,
						children: [text(parent.name)],
					},
				],
				direction: "ltr",
				format: "",
				indent: 0,
				type: "root",
				version: 1,
			},
		};
	}
	json.root.children.push(block);
	await save({
		id: parent.id,
		body: JSON.stringify(json),
		text: plainOf(json.root.children),
	});
}
