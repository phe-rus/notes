import { useQueryClient } from "@tanstack/react-query";
import { type Dated, dayIn, moveLine } from "@/features/notebooks/dates";
import {
	artifactBodyQueryOptions,
	useArtifacts,
} from "@/features/notebooks/notebook";

type Node = { type?: string; text?: string; children?: Node[] };

const collapse = (text: string) => text.replace(/\s+/g, " ").trim();

/** The block whose text is this line, found anywhere in the note. */
function blockOf(node: Node, label: string): Node | null {
	const kids = node.children ?? [];
	if (
		kids.length &&
		kids.every((kid) => kid.type === "text" || kid.type === "linebreak") &&
		collapse(kids.map((kid) => kid.text ?? "").join("")) === label
	)
		return node;
	for (const kid of kids) {
		const found = blockOf(kid, label);
		if (found) return found;
	}

	return null;
}

/**
 * Moves an event to another day (and time) by rewriting the date in its line, in the
 * note's body and its plain text. Rows from tables are left alone. Returns whether it moved.
 */
export function useReschedule() {
	const client = useQueryClient();
	const { artifacts, updateBody } = useArtifacts();

	return async (event: Dated, day: number, time?: string | null) => {
		// One occurrence of a series has no date of its own to rewrite.
		if (event.repeat) return false;
		const note = artifacts.find((a) => a.id === event.noteId);
		if (!note || note.truncated) return false;
		const lines = note.text.split("\n");
		const index = Number(event.key.split(":").pop());
		const line = lines[index];
		if (line === undefined || /^\|.*\|$/.test(line.trim())) return false;
		const moved = moveLine(line, day, time);
		if (moved === null) return false;

		const raw = await client.fetchQuery(artifactBodyQueryOptions(note.id));
		const body = JSON.parse(raw) as { root: Node };
		const block = blockOf(
			body.root,
			collapse(line.replace(/^\s*(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?/, "")),
		);
		const kids = (block?.children ?? []).filter((kid) => kid.type === "text");
		if (!block || !kids.length) return false;
		// The text piece that holds the date changes; a line whose day came from a heading
		// gets the date on its last piece.
		const holder =
			kids.find((kid) => dayIn(kid.text ?? "", Date.now()) !== null) ??
			kids[kids.length - 1];
		const changed = moveLine(holder?.text ?? "", day, time);
		if (!holder || changed === null) return false;
		holder.text = changed;
		lines[index] = moved;
		await updateBody.mutateAsync({
			id: note.id,
			body: JSON.stringify(body),
			text: lines.join("\n"),
		});

		return true;
	};
}
