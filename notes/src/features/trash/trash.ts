import {
	queryOptions,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { z } from "zod";
import {
	artifactBodyQueryOptions,
	artifactSchema,
	artifactsSchema,
	refreshNotebook,
} from "@/features/notebooks/notebook";
import { invokeCommand } from "@/lib/platform";

const deletedArtifactSchema = artifactSchema.extend({
	trashedAt: z.number(),
	trashBatchId: z.string().nullable().default(null),
});

type DeletedArtifact = z.infer<typeof deletedArtifactSchema>;
type TrashEntry = { artifact: DeletedArtifact; count: number };

export const trashQueryOptions = queryOptions({
	queryKey: ["trash"],
	staleTime: 0,
	meta: { toastError: false },
	queryFn: async () =>
		z
			.array(deletedArtifactSchema)
			.parse(await invokeCommand("list_trashed_artifacts")),
});

/** The store owns deletion batches; one restore brings back only that batch. */
export function useTrash() {
	const client = useQueryClient();
	const trash = useQuery(trashQueryOptions);
	const restore = useMutation({
		mutationFn: async ({ id, name }: { id: string; name: string }) => ({
			name,
			items: artifactsSchema.parse(
				await invokeCommand("restore_artifact", { args: { id } }),
			),
		}),
		onSuccess: ({ items }) =>
			Promise.all([
				refreshNotebook(client),
				...items.map((item) =>
					client.invalidateQueries(artifactBodyQueryOptions(item.id)),
				),
			]),
	});

	const afterErase = () =>
		Promise.all([
			client.invalidateQueries(trashQueryOptions),
			refreshNotebook(client),
		]);
	const erase = useMutation({
		mutationFn: ({ id }: { id: string }) =>
			invokeCommand("erase_artifact", { args: { id } }),
		onSuccess: afterErase,
	});
	const emptyAll = useMutation({
		mutationFn: () => invokeCommand("empty_trash"),
		onSuccess: afterErase,
	});

	return {
		trash,
		entries: groupDeleted(trash.data ?? []),
		restore,
		erase,
		emptyAll,
	};
}

function groupDeleted(items: DeletedArtifact[]): TrashEntry[] {
	const batches = new Map<string, DeletedArtifact[]>();
	for (const item of items) {
		const key = item.trashBatchId ?? item.id;
		const batch = batches.get(key);
		if (batch) batch.push(item);
		else batches.set(key, [item]);
	}
	return [...batches.values()].map((batch) => {
		const ids = new Set(batch.map((item) => item.id));
		const artifact =
			batch.find((item) => !item.parentId || !ids.has(item.parentId)) ??
			batch[0];
		return { artifact, count: batch.length };
	});
}
