import {
	queryOptions,
	useMutation,
	useQueryClient,
	useSuspenseQuery,
} from "@tanstack/react-query";
import { z } from "zod";
import { invokeCommand } from "@/lib/platform";

/**
 * The built-in "All notes" folder. It shows every note and takes new ones, but
 * it can't be renamed, deleted or moved. The backend enforces the same rule.
 */
export const ALL_NOTES_ID = "all";

export const artifactKindSchema = z.enum(["folder", "file"]);

export const artifactSchema = z.object({
	id: z.string(),
	name: z.string(),
	kind: artifactKindSchema,
	parentId: z.string().nullable(),
	/** Milliseconds since the Unix epoch. */
	updatedAt: z.number(),
});

export const artifactsSchema = z.array(artifactSchema);

export const newArtifactSchema = artifactSchema.pick({
	name: true,
	kind: true,
	parentId: true,
});

export type ArtifactKind = z.infer<typeof artifactKindSchema>;
export type Artifact = z.infer<typeof artifactSchema>;
export type NewArtifact = z.infer<typeof newArtifactSchema>;

type MoveArtifact = {
	id: string;
	parentId: string | null;
	beforeId: string | null;
};

/** One place that knows the cache key, so every read and invalidation agrees. */
export const artifactsQueryOptions = queryOptions({
	queryKey: ["artifacts"],
	queryFn: async () =>
		artifactsSchema.parse(await invokeCommand("list_artifacts")),
});

/** The notebook's items and the four changes you can make to them. */
export function useArtifacts() {
	const queryClient = useQueryClient();
	const { data: artifacts } = useSuspenseQuery(artifactsQueryOptions);

	const onSuccess = () =>
		queryClient.invalidateQueries({ queryKey: artifactsQueryOptions.queryKey });

	const create = useMutation({
		mutationFn: async (newArtifact: NewArtifact) =>
			artifactSchema.parse(
				await invokeCommand("create_artifact", { args: newArtifact }),
			),
		onSuccess,
	});

	const rename = useMutation({
		mutationFn: async ({ id, name }: Artifact) =>
			artifactSchema.parse(
				await invokeCommand("rename_artifact", { args: { id, name } }),
			),
		onSuccess,
	});

	const remove = useMutation({
		mutationFn: (id: string) =>
			invokeCommand<void>("delete_artifact", { args: { id } }),
		onSuccess,
	});

	const move = useMutation({
		mutationFn: async (args: MoveArtifact) =>
			artifactSchema.parse(await invokeCommand("move_artifact", { args })),
		onSuccess,
	});

	return { artifacts, create, rename, remove, move };
}

/** True when `id` is `ancestorId` or sits anywhere beneath it. */
export function isWithin(
	byId: ReadonlyMap<string, Artifact>,
	ancestorId: string,
	id: string,
) {
	for (let at = byId.get(id); at; at = byId.get(at.parentId ?? "")) {
		if (at.id === ancestorId) return true;
	}
	return false;
}
