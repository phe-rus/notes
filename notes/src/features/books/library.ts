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
export type LibraryChapter = { id: string; title: string; words: number };
export type LibraryEntry = {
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
export type BookPermissions = {
	read: boolean;
	export: boolean;
	shareFile: boolean;
	shareLink: boolean;
	verified: boolean;
};
export type CatalogItem = {
	remoteId: string;
	title: string;
	author: string;
	description: string;
	canonicalUrl: string | null;
	downloadUrl: string | null;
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
	queryFn: () => invokeCommand<LibraryIndex>("books_library"),
});
export const publicationQueryOptions = (id: string) =>
	queryOptions({
		queryKey: ["publication", id],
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
				}));
			return {
				id,
				title: folder.book.title || folder.name,
				author: folder.book.penName,
				description: folder.book.synopsis,
				language: folder.book.language,
				cover: null,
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
		queryFn: async (): Promise<{
			id: string;
			title: string;
			words: number;
			blocks: Block[];
		}> => {
			if (!entry || !chapterId)
				return { id: "", title: "", words: 0, blocks: [] };
			if (entry.origin === "preview") {
				const body = await getContext().query({
					...artifactBodyQueryOptions(chapterId),
					staleTime: "static",
				});
				return {
					...entry.chapters.find((c) => c.id === chapterId)!,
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
) =>
	queryOptions({
		queryKey: ["book-catalogue", source.id, source.endpoint, query, page],
		queryFn: () =>
			invokeCommand<CatalogPage>("books_search", {
				args: { sourceId: source.id, query, page },
			}),
		enabled: source.enabled && !!source.endpoint,
		staleTime: 60_000,
		retry: false,
	});
export function useLibrary() {
	return useSuspenseQuery(libraryQueryOptions);
}
export function useLibraryMutation<T>(command: string) {
	const client = useQueryClient();
	return useMutation({
		mutationFn: (args: Record<string, unknown>) =>
			invokeCommand<T>(command, { args }),
		onSuccess: async () => {
			await Promise.all([
				client.invalidateQueries({ queryKey: ["books-library"] }),
				client.invalidateQueries({ queryKey: ["publication"] }),
				client.invalidateQueries({ queryKey: ["book-permissions"] }),
			]);
		},
	});
}
