import type { QueryClient } from "@tanstack/react-query";
import { useQuery } from "@tanstack/react-query";
import {
	artifactBodyQueryOptions,
	refreshNotebook,
} from "@/features/notebooks/notebook";
import { invokeCommand } from "@/lib/platform";

type SaveComments = {
	client: QueryClient;
	id: string;
	comments: Record<string, { text: string; at: number }>;
};

/** The saved margin comments, ignoring older or unreadable values. */
export function readComments(
	stored: unknown,
): Record<string, { text: string; at: number }> {
	if (typeof stored !== "string") return {};
	try {
		const parsed: unknown = JSON.parse(stored);
		if (!parsed || typeof parsed !== "object") return {};
		return Object.fromEntries(
			Object.entries(parsed).filter(
				(entry): entry is [string, { text: string; at: number }] =>
					typeof entry[1]?.text === "string" &&
					typeof entry[1]?.at === "number",
			),
		);
	} catch {
		return {};
	}
}

/** Every placement observes the shared note's saved body. */
export function useSyncedBody(id: string) {
	return useQuery({ ...artifactBodyQueryOptions(id), enabled: id !== "" }).data;
}

export async function saveNoteComments({ client, id, comments }: SaveComments) {
	await invokeCommand("set_comments", {
		args: { id, comments: JSON.stringify(comments) },
	});
	await refreshNotebook(client);
}

/** Discarding a blank draft removes its recoverable deletion as well. */
export async function eraseEmptyDraft(client: QueryClient, id: string) {
	await invokeCommand("erase_artifact", { args: { id } });
	await refreshNotebook(client);
}
