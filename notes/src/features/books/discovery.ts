import { useQueries, useQueryClient } from "@tanstack/react-query";
import {
	type BookSource,
	type CatalogItem,
	catalogQueryOptions,
} from "./library";

const GENRES = [
	{ title: "Fantasy", subject: "Fantasy" },
	{ title: "Sci-fi", subject: "Science fiction" },
	{ title: "Romance", subject: "Love stories" },
	{ title: "Mystery", subject: "Detective and mystery stories" },
	{ title: "Adventure", subject: "Adventure" },
	{ title: "Horror", subject: "Horror" },
	{ title: "Comedy", subject: "Humor" },
];
export type DiscoveryBook = { source: BookSource; item: CatalogItem };
const sessionSeed = Math.random().toString(36);
function rank(value: string) {
	let hash = 2166136261;
	for (const char of value)
		hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
	return hash >>> 0;
}

/** Blend sources into genre shelves. Cached fetch timestamps keep ordering stable. */
export function useBookDiscovery(sources: BookSource[], visibleGenres = 2) {
	const client = useQueryClient();
	const genres = GENRES.slice(0, visibleGenres);
	const requests = genres.flatMap((genre) =>
		sources.map((source) => ({ genre, source })),
	);
	const results = useQueries({
		queries: requests.map(({ genre, source }) =>
			catalogQueryOptions(source, "", undefined, genre.subject),
		),
	});
	const shelves = genres.map((genre) => {
		const matching = requests.flatMap((request, index) =>
			request.genre === genre
				? [{ source: request.source, result: results[index] }]
				: [],
		);
		const seen = new Set<string>();
		const books = matching
			.flatMap(({ source, result }) =>
				(result.data?.items ?? []).map((item) => ({
					source,
					item,
					rank: rank(
						`${sessionSeed}:${genre.subject}:${result.dataUpdatedAt}:${source.id}:${item.remoteId}`,
					),
				})),
			)
			.filter(({ source, item }) => {
				const identity = item.canonicalUrl ?? `${source.id}:${item.remoteId}`;
				if (seen.has(identity)) return false;
				seen.add(identity);
				return true;
			})
			.sort((a, b) => a.rank - b.rank)
			.slice(0, 23);
		return {
			...genre,
			books,
			loading: matching.some(({ result }) => result.isPending),
			refreshing: matching.some(({ result }) => result.isFetching),
			error: matching.some(({ result }) => result.isError),
			retry: () => {
				for (const { result } of matching) void result.refetch();
			},
		};
	});
	return {
		shelves,
		hasMore: visibleGenres < GENRES.length,
		refreshing: results.some((result) => result.isFetching),
		refresh: () =>
			Promise.all([
				client.invalidateQueries({ queryKey: ["book-catalogue"] }),
				client.invalidateQueries({
					queryKey: ["catalogue-cover"],
					predicate: (query) => query.state.status === "error",
				}),
			]),
	};
}
