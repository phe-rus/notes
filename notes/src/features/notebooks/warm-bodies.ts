import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { type Artifact, artifactBodyQueryOptions } from "./notebook";

/**
 * Reads the first few notes' bodies a moment after a list shows, so opening one finds its body
 * already in memory and the page can start moving at once. Locked notes are never read ahead.
 */
export function useWarmBodies(notes: Artifact[], limit = 6) {
	const queryClient = useQueryClient();
	const ids = notes
		.filter((note) => note.kind === "file" && !note.sensitive)
		.slice(0, limit)
		.map((note) => note.id)
		.join(",");
	useEffect(() => {
		if (!ids) return;
		const timer = setTimeout(() => {
			for (const id of ids.split(","))
				void queryClient
					.query(artifactBodyQueryOptions(id))
					.catch(() => undefined);
		}, 200);
		return () => clearTimeout(timer);
	}, [ids, queryClient]);
}
