import {
	type QueryClient,
	queryOptions,
	useMutation,
	useQueryClient,
	useSuspenseQuery,
} from "@tanstack/react-query";
import { useSelector } from "@tanstack/react-store";
import { useMemo } from "react";
import { z } from "zod";
import { preferences } from "@/features/settings/preferences";
import { invokeCommand } from "@/lib/platform";
import { chooseClient, fillFor } from "./business";
import { noteFlushers } from "./note-lifecycle";
import { hiddenTitle, revealedSensitiveNote } from "./sensitive";

/**
 * The built-in "All notes" view shows every folder and note. Its sidebar row
 * has no add action and cannot be renamed, deleted, moved or dropped into.
 */
export const ALL_NOTES_ID = "all";

export const artifactKindSchema = z.enum(["folder", "file"]);

export const propertySchema = z.object({
	id: z.string(),
	name: z.string(),
	kind: z.enum([
		"text",
		"number",
		"date",
		"checkbox",
		"select",
		"multiselect",
		"status",
		"url",
		"edited",
	]),
	options: z.array(z.string()).default([]),
});
export const databaseSchema = z.object({
	properties: z.array(propertySchema),
	view: z.enum(["table", "list", "gallery", "board"]),
	groupBy: z.string().nullable().default(null),
	filters: z
		.array(
			z.object({
				property: z.string(),
				op: z.string(),
				value: z.string().default(""),
			}),
		)
		.default([]),
	sortBy: z.string().nullable().default(null),
	descending: z.boolean().default(false),
	filter: z.string().default(""),
	enabled: z.boolean().default(true),
});
export type PropertyDefinition = z.infer<typeof propertySchema>;
export type DatabaseConfig = z.infer<typeof databaseSchema>;

export const bookSchema = z.object({
	title: z.string(),
	penName: z.string().default(""),
	kind: z
		.enum(["novel", "lightNovel", "collection", "manga", "periodical"])
		.default("novel"),
	synopsis: z.string().default(""),
	releaseMode: z.enum(["serial", "all"]).default("serial"),
	releaseCadence: z.enum(["ready", "daily", "weekly"]).default("ready"),
	freeCount: z.number().default(3),
	supportLink: z.string().default(""),
	numbered: z.boolean().default(false),
	subtitle: z.string().default(""),
	series: z.string().default(""),
	seriesNumber: z.number().nullable().default(null),
	genres: z.array(z.string()).default([]),
	tags: z.array(z.string()).default([]),
	warnings: z.array(z.string()).default([]),
	language: z.string().default(""),
	coverBlobId: z.string().nullable().default(null),
	levels: z.array(z.string()).default([]),
	direction: z.enum(["ltr", "rtl"]).default("ltr"),
	originality: z
		.object({
			basis: z.enum(["own", "publicDomain", "permission"]),
			source: z.string().nullable().default(null),
			proofBlobId: z.string().nullable().default(null),
		})
		.nullable()
		.default(null),
	credits: z
		.array(
			z.object({
				blobId: z.string().nullable().default(null),
				text: z.string(),
			}),
		)
		.default([]),
	sourceBlobId: z.string().nullable().default(null),
	sourceFormat: z.string().nullable().default(null),
	imported: z.boolean().default(false),
});
export type BookConfig = z.infer<typeof bookSchema>;

export const artifactSchema = z.object({
	id: z.string(),
	name: z.string(),
	kind: artifactKindSchema,
	parentId: z.string().nullable(),
	/** Milliseconds since the Unix epoch. */
	updatedAt: z.number(),
	/** The start of what the note says as plain lines (at most 8,000 characters), for previews and card faces. */
	text: z.string(),
	/** The #tags and word count of the whole note, worked out where the full text is. */
	tags: z.array(z.string()).default([]),
	words: z.number().default(0),
	/** The note is longer than `text`; its whole body comes from `get_artifact_body`. */
	truncated: z.boolean().default(false),
	database: databaseSchema.nullable().default(null),
	book: bookSchema.nullable().default(null),
	props: z
		.record(
			z.string(),
			z.union([
				z.string(),
				z.number(),
				z.boolean(),
				z.null(),
				z.array(z.string()),
			]),
		)
		.default({}),
	isTemplate: z.boolean().default(false),
	pinned: z.boolean().default(false),
	sensitive: z.boolean().default(false),
	links: z.array(z.string()).default([]),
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

/** Stable query keys keep typing from creating a new cache entry for every save. */
export const GRAPH_QUERY_KEY = "note-graph";
const DERIVED_KEYS = ["connections", GRAPH_QUERY_KEY, "search"];

/** Reads built from note text; they go stale whenever a note changes. */
export function refreshDerived(client: QueryClient) {
	return Promise.all(
		DERIVED_KEYS.map((key) => client.invalidateQueries({ queryKey: [key] })),
	);
}

export async function refreshNotebook(client: QueryClient) {
	await Promise.all([
		client.invalidateQueries({ queryKey: ["artifacts"] }),
		client.invalidateQueries({ queryKey: ["trash"] }),
		refreshDerived(client),
	]);
}

/** After files changed outside the app: notebook data and every open body, nothing else. */
export async function refreshAfterExternalEdit(client: QueryClient) {
	await Promise.all([
		refreshNotebook(client),
		client.invalidateQueries({ queryKey: ["artifact-body"] }),
	]);
}

/** Puts a name in the local list now, ahead of the write, and drops any refresh still on its way that would bring back an older one. */
async function showName(queryClient: QueryClient, id: string, name: string) {
	await queryClient.cancelQueries({ queryKey: artifactsQueryOptions.queryKey });
	queryClient.setQueryData(
		artifactsQueryOptions.queryKey,
		(list?: Artifact[]) =>
			list?.map((artifact) =>
				artifact.id === id ? { ...artifact, name } : artifact,
			),
	);
}

/** A note's body, read from its file when the note opens: the list leaves bodies out. */
export const artifactBodyQueryOptions = (id: string) =>
	queryOptions({
		queryKey: ["artifact-body", id],
		queryFn: () => invokeCommand<string>("get_artifact_body", { args: { id } }),
	});

/**
 * The notebook's items as lists show them: a sensitive note's title can stay hidden
 * ("Sensitive note, 10 Dec") until the note is opened and revealed.
 */
export function useListedArtifacts() {
	const { data: stored } = useSuspenseQuery(artifactsQueryOptions);
	const hideTitles = useSelector(preferences).hideSensitiveTitles;
	const revealed = useSelector(revealedSensitiveNote);

	return useMemo(
		() =>
			hideTitles
				? stored.map((note) =>
						note.sensitive && note.id !== revealed
							? { ...note, name: hiddenTitle(note.updatedAt) }
							: note,
					)
				: stored,
		[stored, hideTitles, revealed],
	);
}

/** The notebook's items and the four changes you can make to them. */
export function useArtifacts() {
	const queryClient = useQueryClient();
	const artifacts = useListedArtifacts();

	const onSuccess = () => refreshNotebook(queryClient);

	const create = useMutation({
		mutationFn: async (newArtifact: NewArtifact) =>
			artifactSchema.parse(
				await invokeCommand("create_artifact", { args: newArtifact }),
			),
		onSuccess,
	});
	const createFromTemplate = useMutation({
		mutationFn: async (args: {
			templateId: string;
			parentId: string | null;
		}) => {
			await noteFlushers.get(args.templateId)?.();
			const client = await chooseClient(args.templateId);
			const { fill, used } = fillFor(args.templateId, client);
			const made = artifactSchema.parse(
				await invokeCommand("create_from_template", {
					args: { ...args, fill },
				}),
			);
			used();

			return made;
		},
		onSuccess,
	});
	const duplicate = useMutation({
		mutationFn: async (id: string) => {
			await noteFlushers.get(id)?.();
			return artifactSchema.parse(
				await invokeCommand("duplicate_artifact", { args: { id } }),
			);
		},
		onSuccess,
	});
	const setPinned = useMutation({
		mutationFn: (args: { id: string; pinned: boolean }) =>
			invokeCommand("set_pinned", { args }),
		onSuccess,
	});
	const setTemplate = useMutation({
		mutationFn: (args: { id: string; template: boolean }) =>
			invokeCommand("set_template", { args }),
		onSuccess,
	});
	const setSensitive = useMutation({
		mutationFn: async (args: { id: string; sensitive: boolean }) => {
			await noteFlushers.get(args.id)?.();
			return artifactSchema.parse(
				await invokeCommand("set_artifact_sensitive", { args }),
			);
		},
		onSuccess: async (saved) => {
			revealedSensitiveNote.set(null);
			await queryClient.cancelQueries({
				queryKey: artifactsQueryOptions.queryKey,
			});
			queryClient.setQueryData(
				artifactsQueryOptions.queryKey,
				(list?: Artifact[]) =>
					list?.map((item) => (item.id === saved.id ? saved : item)),
			);
			await onSuccess();
		},
	});

	// The new name shows at once, from the local list; the write follows. What
	// comes back refreshes its text and time without undoing a newer typed name.
	const rename = useMutation({
		mutationFn: async ({ id, name }: Artifact) =>
			artifactSchema.parse(
				await invokeCommand("rename_artifact", { args: { id, name } }),
			),
		onMutate: ({ id, name }) => showName(queryClient, id, name),
		onSuccess: async (saved) => {
			queryClient.setQueryData(
				artifactsQueryOptions.queryKey,
				(list?: Artifact[]) =>
					list?.map((artifact) =>
						artifact.id === saved.id
							? {
									...artifact,
									updatedAt: saved.updatedAt,
									text:
										artifact.name === saved.name ? saved.text : artifact.text,
								}
							: artifact,
					),
			);
			const bodyQuery = artifactBodyQueryOptions(saved.id);
			await queryClient.cancelQueries({ queryKey: bodyQuery.queryKey });
			await queryClient.fetchQuery({ ...bodyQuery, staleTime: 0 });
			await refreshDerived(queryClient);
		},
		onError: onSuccess,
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

	const updateBody = useMutation({
		mutationFn: async (args: { id: string; body: string; text: string }) =>
			artifactSchema.parse(
				await invokeCommand("update_artifact_body", { args }),
			),
		// The editor already shows what was typed. Keep the body a reopened note
		// starts from current, and refresh the lists.
		// The saved note replaces its row; only reads built from text are refetched, not the whole list.
		onSuccess: (saved, { id, body }) => {
			queryClient.setQueryData(artifactBodyQueryOptions(id).queryKey, body);
			queryClient.setQueryData(
				artifactsQueryOptions.queryKey,
				(list?: Artifact[]) =>
					list?.map((artifact) =>
						artifact.id === saved.id
							? { ...artifact, ...saved, name: artifact.name }
							: artifact,
					),
			);
			return refreshDerived(queryClient);
		},
	});

	return {
		artifacts,
		create,
		createFromTemplate,
		duplicate,
		setTemplate,
		setPinned,
		setSensitive,
		rename,
		remove,
		move,
		updateBody,
		showName: (id: string, name: string) => showName(queryClient, id, name),
	};
}

/** The folders from the top down to `id`, for a path above a note. */
export function trailOf(
	byId: ReadonlyMap<string, Artifact>,
	id: string | null,
) {
	const trail: { id: string; name: string }[] = [];
	for (let at = byId.get(id ?? ""); at; at = byId.get(at.parentId ?? "")) {
		trail.unshift({ id: at.id, name: at.name });
	}
	return trail;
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

export function notesIn(artifacts: Artifact[], folderId: string) {
	const byId = new Map(artifacts.map((artifact) => [artifact.id, artifact]));

	return artifacts
		.filter(
			(artifact) =>
				artifact.kind === "file" &&
				(folderId === ALL_NOTES_ID || isWithin(byId, folderId, artifact.id)),
		)
		.sort((a, b) => b.updatedAt - a.updatedAt);
}

/** One line of a note's saved text, with the marker that says what kind of block it came from. */
export function notesByTag(artifacts: Artifact[]): Array<[string, Artifact[]]> {
	const byTag = new Map<string, Artifact[]>();
	for (const artifact of artifacts) {
		if (artifact.kind !== "file") continue;
		for (const tag of artifact.tags)
			byTag.set(tag, [...(byTag.get(tag) ?? []), artifact]);
	}

	return [...byTag].sort(
		(a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]),
	);
}
