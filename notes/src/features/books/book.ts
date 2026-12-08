import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
	type Artifact,
	artifactsQueryOptions,
	type BookConfig,
	refreshNotebook,
} from "@/features/notebooks/notebook";
import { invokeCommand } from "@/lib/platform";

export const CHAPTER_STATE_KEY = "notables:chapter-state";
export const CHAPTER_FREE_KEY = "notables:free";

export type Chapter = {
	note: Artifact;
	ready: boolean;
	free: boolean;
	/** The volume (subfolder) it sits in, when the book has them. */
	volume: Artifact | null;
};

/** Words are counted from the light list, so contents never need whole bodies. */
export type BookContents = {
	book: Artifact;
	chapters: Chapter[];
	words: number;
};

export function booksIn(list: Artifact[]): Artifact[] {
	return list.filter((a) => a.kind === "folder" && a.book);
}

/** The chapters of a book in tree order: volumes first by position, notes inside each. */
export function contentsOf(list: Artifact[], book: Artifact): BookContents {
	const kids = (id: string) => list.filter((a) => a.parentId === id);
	const chapters: Chapter[] = [];
	const take = (parent: Artifact, volume: Artifact | null) => {
		for (const item of kids(parent.id)) {
			if (item.kind === "folder" && !volume) take(item, item);
			else if (item.kind === "file" && !item.sensitive)
				chapters.push({
					note: item,
					ready: item.props[CHAPTER_STATE_KEY] === "ready",
					free: item.props[CHAPTER_FREE_KEY] === true,
					volume,
				});
		}
	};
	take(book, null);
	return {
		book,
		chapters,
		words: chapters.reduce((sum, c) => sum + c.note.words, 0),
	};
}

export function useBooks() {
	return useQuery({
		...artifactsQueryOptions,
		select: (list) => booksIn(list).map((book) => contentsOf(list, book)),
	});
}

export function useBook(id: string) {
	return useQuery({
		...artifactsQueryOptions,
		select: (list) => {
			const book = list.find((a) => a.id === id && a.book);
			return book ? contentsOf(list, book) : null;
		},
	});
}

export function useSetBook() {
	const client = useQueryClient();
	return useMutation({
		mutationFn: (args: { id: string; book: BookConfig | null }) =>
			invokeCommand("book_set", { args }),
		onSuccess: () => refreshNotebook(client),
	});
}

export function useSetChapter() {
	const client = useQueryClient();
	return useMutation({
		mutationFn: (args: {
			id: string;
			chapterState?: "draft" | "ready";
			free?: boolean;
		}) => invokeCommand("chapter_set", { args }),
		onSuccess: () => refreshNotebook(client),
	});
}

export const BOOK_KINDS = [
	{ value: "novel", label: "Novel" },
	{ value: "lightNovel", label: "Light novel" },
	{ value: "collection", label: "Collection" },
	{ value: "manga", label: "Manga" },
	{ value: "periodical", label: "Newspaper or magazine" },
] as const;
