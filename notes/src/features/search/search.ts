import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import {
	type Artifact,
	artifactSchema,
	isWithin,
} from "@/features/notebooks/notebook";
import { hiddenTitle } from "@/features/notebooks/sensitive";
import { invokeCommand } from "@/lib/platform";

const searchResultsSchema = z.object({
	total: z.number(),
	hits: z.array(z.object({ artifact: artifactSchema, snippet: z.string() })),
});

export const searchSchema = z.object({
	q: z.string().optional().catch(undefined),
	tag: z
		.string()
		.transform((tag) => tag.trim().replace(/^#/, ""))
		.optional()
		.catch(undefined),
	folder: z.string().optional().catch(undefined),
	kind: z.enum(["all", "templates"]).optional().catch(undefined),
	sort: z.enum(["relevance", "recent"]).optional().catch(undefined),
	date: z.iso.date().optional().catch(undefined),
	scope: z.enum(["all", "notes", "books"]).optional().catch(undefined),
});

export type SearchCriteria = z.infer<typeof searchSchema>;

type SearchRequest = { criteria: SearchCriteria; hideTitles: boolean };

/** One query for word searches, with tags and other filters kept in the URL. */
export function searchQueryOptions({ criteria, hideTitles }: SearchRequest) {
	const filter = {
		folderId:
			criteria.folder && criteria.folder !== "all" ? criteria.folder : null,
		tag: criteria.tag ? `#${criteria.tag}` : null,
		templatesOnly: criteria.kind === "templates",
		modifiedSince: criteria.date
			? new Date(`${criteria.date}T00:00:00`).getTime()
			: null,
		sortRecent: criteria.sort === "recent",
	};
	const query = criteria.q ?? "";
	return queryOptions({
		queryKey: ["search", query, filter, hideTitles],
		enabled: !!query.trim(),
		queryFn: async ({ signal }) => {
			await waitForTyping(signal);
			const result = searchResultsSchema.parse(
				await invokeCommand("search_notes", { args: { query, filter } }),
			);
			return {
				...result,
				hits: result.hits.map((hit) => ({
					...hit,
					artifact:
						hit.artifact.sensitive && hideTitles
							? { ...hit.artifact, name: hiddenTitle(hit.artifact.updatedAt) }
							: hit.artifact,
				})),
			};
		},
	});
}

/** Tag browsing does not need a word query; use the notebook's existing summaries. */
export function taggedSearchResults(
	artifacts: Artifact[],
	criteria: SearchCriteria,
) {
	const byId = new Map(artifacts.map((artifact) => [artifact.id, artifact]));
	const tag = criteria.tag?.toLowerCase();
	const since = criteria.date
		? new Date(`${criteria.date}T00:00:00`).getTime()
		: null;
	return artifacts
		.filter(
			(artifact) =>
				artifact.kind === "file" &&
				!artifact.sensitive &&
				(tag
					? artifact.tags.some((value) => value.toLowerCase() === `#${tag}`)
					: artifact.tags.length > 0) &&
				(!criteria.folder ||
					criteria.folder === "all" ||
					isWithin(byId, criteria.folder, artifact.id)) &&
				(criteria.kind !== "templates" || artifact.isTemplate) &&
				(since === null || artifact.updatedAt >= since),
		)
		.sort((a, b) => b.updatedAt - a.updatedAt);
}

function waitForTyping(signal: AbortSignal) {
	return new Promise<void>((resolve, reject) => {
		if (signal.aborted) {
			reject(signal.reason);
			return;
		}
		const onAbort = () => {
			clearTimeout(timer);
			reject(signal.reason);
		};
		const timer = setTimeout(() => {
			signal.removeEventListener("abort", onAbort);
			resolve();
		}, 150);
		signal.addEventListener("abort", onAbort, { once: true });
	});
}
