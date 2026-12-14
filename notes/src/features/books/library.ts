import {
	queryOptions,
	useMutation,
	useQueryClient,
	useSuspenseQuery,
} from "@tanstack/react-query";
import {
	artifactBodyQueryOptions,
	artifactsQueryOptions,
} from "@/features/notebooks/notebook";
import { invokeCommand } from "@/lib/platform";
import { getContext } from "@/lib/query-client";
import { contentsOf } from "./book";
import { type Block, blocksOf } from "./reader-blocks";
export type Licence = {
	statement: string;
	evidenceUrl: string | null;
	grant: { payload: string; signature: string } | null;
};
export type LibraryChapter = {
	id: string;
	title: string;
	words: number;
	updatedAt?: number;
	volume?: { id: string; name: string } | null;
};
export type SocialLinks = {
	comments: string | null;
	like: string | null;
	report: string | null;
};
export type LibraryEntry = {
	social?: SocialLinks | null;
	id: string;
	title: string;
	author: string;
	description: string;
	language: string;
	cover: string | null;
	format: string;
	origin: string;
	sourceId: string | null;
	remoteId: string | null;
	canonicalUrl: string | null;
	licence: Licence;
	sha256: string;
	addedAt: number;
	chapters: LibraryChapter[];
	words: number;
	collections: string[];
};
export type BookSource = {
	id: string;
	name: string;
	kind: "opds" | "archive";
	endpoint: string | null;
	enabled: boolean;
	builtin: boolean;
};
export type LibraryIndex = {
	version: number;
	entries: LibraryEntry[];
	sources: BookSource[];
};
export type BookImportResult = {
	added: number;
	existing: number;
	cancelled: boolean;
};
export function useCancelBookImport() {
	return useMutation({
		mutationFn: () => invokeCommand("books_cancel_import"),
	});
}
export type BookPermissions = {
	read: boolean;
	copyText: boolean;
	export: boolean;
	shareFile: boolean;
	shareLink: boolean;
	verified: boolean;
};
export type CatalogItem = {
	metadata?: {
		genres: string[];
		language: string;
		publisher: string;
		published: string;
		pages: number | null;
	};
	coverUrl?: string | null;
	formats?: string[];
	social?: SocialLinks | null;
	remoteId: string;
	title: string;
	author: string;
	description: string;
	canonicalUrl: string | null;
	downloadUrl: string | null;
	pdfDownloadUrl?: string | null;
	previewUrl: string | null;
	licence: Licence;
};
export type CatalogPage = {
	items: CatalogItem[];
	next: string | null;
	remoteSearch: boolean;
};
export const libraryQueryOptions = queryOptions({
	queryKey: ["books-library"],
	staleTime: Number.POSITIVE_INFINITY,
	gcTime: Number.POSITIVE_INFINITY,
	queryFn: () => invokeCommand<LibraryIndex>("books_library"),
});
export const publicationQueryOptions = (id: string) =>
	queryOptions({
		queryKey: ["publication", id],
		staleTime: (query) =>
			query.state.data?.origin === "preview"
				? 60_000
				: Number.POSITIVE_INFINITY,
		gcTime: Number.POSITIVE_INFINITY,
		queryFn: async () => {
			const client = getContext();
			const library = await client.query({
				...libraryQueryOptions,
				staleTime: "static",
			});
			const entry = library.entries.find((e) => e.id === id);
			if (entry) return entry;
			// Only an explicitly opened manuscript is adapted; it never enters the reader library.
			const artifacts = await client.query({
				...artifactsQueryOptions,
				staleTime: "static",
			});
			const hidden = (id: string): boolean => {
				const visited = new Set<string>();
				let current = artifacts.find((a) => a.id === id);
				while (current) {
					if (current.sensitive || visited.has(current.id)) return true;
					visited.add(current.id);
					current = artifacts.find((a) => a.id === current?.parentId);
				}
				return false;
			};
			const folder = artifacts.find(
				(a) => a.id === id && a.book && !hidden(a.id),
			);
			if (!folder?.book) return null;
			const contents = contentsOf(artifacts, folder);
			const chapters = contents.chapters
				.filter((c) => !hidden(c.note.id))
				.map((c) => ({
					id: c.note.id,
					title: c.note.name,
					words: c.note.words,
					updatedAt: c.note.updatedAt,
					volume: c.volume ? { id: c.volume.id, name: c.volume.name } : null,
				}));
			return {
				id,
				title: folder.book.title || folder.name,
				author: folder.book.penName,
				description: folder.book.synopsis,
				language: folder.book.language,
				cover: folder.book.coverBlobId,
				format: "manuscript",
				origin: "preview",
				sourceId: null,
				remoteId: null,
				canonicalUrl: null,
				licence: {
					statement: "Private manuscript preview. Nothing is published.",
					evidenceUrl: null,
					grant: null,
				},
				sha256: "",
				addedAt: folder.updatedAt,
				chapters,
				words: chapters.reduce((n, c) => n + c.words, 0),
				collections: [],
			} satisfies LibraryEntry;
		},
	});
export const chapterQueryOptions = (
	entry: LibraryEntry | null,
	chapterId?: string,
) =>
	queryOptions({
		queryKey: ["publication-chapter", entry?.id, chapterId],
		staleTime: entry?.origin === "preview" ? 60_000 : Number.POSITIVE_INFINITY,
		queryFn: async (): Promise<{
			id: string;
			title: string;
			words: number;
			blocks: Block[];
		}> => {
			if (!entry || !chapterId)
				return { id: "", title: "", words: 0, blocks: [] };
			if (entry.origin === "preview") {
				const chapter = entry.chapters.find((c) => c.id === chapterId);
				if (!chapter)
					throw new Error(
						"This chapter is not part of this manuscript preview.",
					);
				const body = await getContext().query({
					...artifactBodyQueryOptions(chapterId),
					staleTime: "static",
				});
				return {
					...chapter,
					blocks: blocksOf(body),
				};
			}
			return invokeCommand("books_chapter", {
				args: { id: entry.id, chapterId },
			});
		},
	});
export const permissionsQueryOptions = (entry: LibraryEntry | null) =>
	queryOptions({
		queryKey: ["book-permissions", entry?.id],
		queryFn: () =>
			!entry || entry.origin === "preview"
				? Promise.resolve<BookPermissions>({
						read: true,
						copyText: entry?.origin === "preview",
						export: false,
						shareFile: false,
						shareLink: false,
						verified: false,
					})
				: invokeCommand<BookPermissions>("books_permissions", {
						args: { id: entry.id },
					}),
	});
export const catalogQueryOptions = (
	source: BookSource,
	query: string,
	page?: string,
	category?: string,
	publicationType?: string,
) =>
	queryOptions({
		queryKey: [
			"book-catalogue",
			source.id,
			source.endpoint,
			query,
			page,
			category,
			publicationType,
		],
		queryFn: () =>
			invokeCommand<CatalogPage>("books_search", {
				args: { sourceId: source.id, query, page, category, publicationType },
			}),
		enabled: source.enabled && !!source.endpoint,
		staleTime: Number.POSITIVE_INFINITY,
		gcTime: Number.POSITIVE_INFINITY,
		retry: false,
		meta: { toastError: false },
	});
export function useLibrary() {
	return useSuspenseQuery(libraryQueryOptions);
}
export function useLibraryMutation<T>(command: string) {
	const client = useQueryClient();
	return useMutation({
		mutationFn: async (args: Record<string, unknown>) => {
			const result = await invokeCommand<T>(command, { args });
			// Read the native index after a mutation so imports appear without
			// reopening Library, including when its route was loaded from cache.
			const library = await invokeCommand<LibraryIndex>("books_library");
			client.setQueryData(libraryQueryOptions.queryKey, library);
			await Promise.all([
				client.invalidateQueries({ queryKey: ["publication"] }),
				client.invalidateQueries({ queryKey: ["book-permissions"] }),
				...(command.startsWith("books_source")
					? [
							client.invalidateQueries({ queryKey: ["book-catalogue"] }),
							client.invalidateQueries({ queryKey: ["book-catalogue-pages"] }),
							client.invalidateQueries({ queryKey: ["book-catalogue-item"] }),
							client.invalidateQueries({ queryKey: ["catalogue-cover"] }),
						]
					: []),
			]);
			return result;
		},
	});
}

/** Source identity remains visible even when two editions have the same title. */
export function publicationSourceName(
	entry: LibraryEntry,
	sources: BookSource[],
) {
	if (entry.origin === "preview") return "Private preview";
	if (entry.origin === "import") return "Imported";
	return (
		sources.find((source) => source.id === entry.sourceId)?.name ?? "Downloaded"
	);
}
