import {
	queryOptions,
	useMutation,
	useQueryClient,
} from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import {
	type Artifact,
	artifactSchema,
	GRAPH_QUERY_KEY,
	refreshNotebook,
} from "@/features/notebooks/notebook";
import { invokeCommand } from "@/lib/platform";
import { toast } from "@/lib/toast";

export const mindMapSearchSchema = z.object({
	map: z.string().optional().catch(undefined),
});

const mindMapGraphSchema = z.object({
	nodes: z.array(artifactSchema),
	edges: z.array(z.tuple([z.string(), z.string()])),
	contains: z.array(z.tuple([z.string(), z.string()])),
});

export const mindMapQueryOptions = queryOptions({
	queryKey: [GRAPH_QUERY_KEY],
	queryFn: async () =>
		mindMapGraphSchema.parse(await invokeCommand("note_graph")),
});

/** A folder's contents alone do not constitute an explicitly started map. */
export function hasMindMap(item: Artifact | undefined) {
	return (
		item?.kind === "folder" &&
		!item.sensitive &&
		item.props["notables:mindmap"] === true
	);
}

/** Starting is an explicit user mutation, saved in the sealed folder metadata. */
export function useStartMindMap() {
	const client = useQueryClient();
	const navigate = useNavigate();
	return useMutation({
		mutationFn: (id: string) =>
			invokeCommand("start_mind_map", { args: { id } }),
		onSuccess: async (_, id) => {
			await refreshNotebook(client);
			await navigate({ to: "/graph", search: { map: id } });
		},
		onError: () => toast.error("Couldn't start this mind map"),
	});
}
