import {
	queryOptions,
	useMutation,
	useQueryClient,
	useSuspenseQuery,
} from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import {
	type Artifact,
	artifactsQueryOptions,
	type BookConfig,
	refreshNotebook,
} from "@/features/notebooks/notebook";
import { invokeCommand } from "@/lib/platform";

export const CHAPTER_STATE_KEY = "notables:chapter-state";
export const CHAPTER_FREE_KEY = "notables:free";
/** A note marked with this is a front or back page of the book, never a chapter. */
export const MATTER_KEY = "notables:matter";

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

/**
 * The chapters of a book in tree order. They are the notes under its Manuscript, however the author
 * arranged them (volumes as folders, parts, or none). A note under a note is that chapter's sub-note,
 * never a chapter. A book with no Manuscript reads its own notes the same way.
 */
export function contentsOf(list: Artifact[], book: Artifact): BookContents {
	const kids = (id: string) => list.filter((a) => a.parentId === id);
	const manuscript = kids(book.id).find(
		(a) => a.kind === "folder" && a.name.trim().toLowerCase() === "manuscript",
	);
	const root = manuscript ?? book;
	const chapters: Chapter[] = [];
	const take = (parent: Artifact, volume: Artifact | null) => {
		for (const item of kids(parent.id)) {
			if (item.kind === "folder") take(item, volume ?? item);
			else if (!item.sensitive && !item.props[MATTER_KEY])
				chapters.push({
					note: item,
					ready: item.props[CHAPTER_STATE_KEY] === "ready",
					free: item.props[CHAPTER_FREE_KEY] === true,
					volume,
				});
		}
	};
	take(root, null);
	return {
		book,
		chapters,
		words: chapters.reduce((sum, c) => sum + c.note.words, 0),
	};
}

export const booksQueryOptions = queryOptions({
	...artifactsQueryOptions,
	select: (list) => booksIn(list).map((book) => contentsOf(list, book)),
});
export const bookQueryOptions = (id: string) =>
	queryOptions({
		...artifactsQueryOptions,
		select: (list) => {
			const book = list.find((a) => a.id === id && a.book);
			return book ? contentsOf(list, book) : null;
		},
	});
export function useBooks() {
	return useSuspenseQuery(booksQueryOptions);
}
export function useBook(id: string) {
	return useSuspenseQuery(bookQueryOptions(id));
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

/** The languages a book is written in; the code is what the reader and stores get. */
export const LANGUAGES = [
	{ value: "en", label: "English" },
	{ value: "es", label: "Spanish" },
	{ value: "fr", label: "French" },
	{ value: "de", label: "German" },
	{ value: "it", label: "Italian" },
	{ value: "pt", label: "Portuguese" },
	{ value: "nl", label: "Dutch" },
	{ value: "sv", label: "Swedish" },
	{ value: "pl", label: "Polish" },
	{ value: "ru", label: "Russian" },
	{ value: "tr", label: "Turkish" },
	{ value: "ar", label: "Arabic" },
	{ value: "he", label: "Hebrew" },
	{ value: "fa", label: "Persian" },
	{ value: "ur", label: "Urdu" },
	{ value: "hi", label: "Hindi" },
	{ value: "id", label: "Indonesian" },
	{ value: "vi", label: "Vietnamese" },
	{ value: "th", label: "Thai" },
	{ value: "zh", label: "Chinese" },
	{ value: "ja", label: "Japanese" },
	{ value: "ko", label: "Korean" },
];
/** Languages written right to left: choosing one turns the reading direction that way. */
export const RIGHT_TO_LEFT = new Set(["ar", "he", "fa", "ur"]);

/** The device's language when the list has it, otherwise English. */
export const deviceLanguage = () => {
	const code = (
		typeof navigator === "undefined" ? "" : navigator.language
	).slice(0, 2);
	return LANGUAGES.some((l) => l.value === code) ? code : "en";
};

/** A book with nothing filled in but its title. */
export const blankBook = (name: string): BookConfig => ({
	title: name,
	penName: "",
	releaseMode: "serial",
	releaseCadence: "ready",
	freeCount: 3,
	supportLink: "",
	numbered: false,
	subtitle: "",
	series: "",
	seriesNumber: null,
	genres: [],
	tags: [],
	warnings: [],
	kind: "novel",
	synopsis: "",
	language: deviceLanguage(),
	coverBlobId: null,
	levels: [],
	direction: "ltr",
	originality: null,
	credits: [],
	sourceBlobId: null,
	sourceFormat: null,
	imported: false,
});

/**
 * One click: the folder becomes a book, gets a Manuscript folder if it has none, and opens on its
 * own page. Nothing is asked first; the details are filled in on the page.
 */
export function useMakeBook() {
	const client = useQueryClient();
	const navigate = useNavigate();
	return useMutation({
		mutationFn: async ({
			folder,
			list,
		}: {
			folder: Artifact;
			list: Artifact[];
		}) => {
			await invokeCommand("book_set", {
				args: { id: folder.id, book: blankBook(folder.name) },
			});
			const has = list.some(
				(a) =>
					a.parentId === folder.id &&
					a.kind === "folder" &&
					a.name.trim().toLowerCase() === "manuscript",
			);
			if (!has)
				await invokeCommand("create_artifact", {
					args: { name: "Manuscript", kind: "folder", parentId: folder.id },
				});
			return folder.id;
		},
		onSuccess: async (id) => {
			await refreshNotebook(client);
			void navigate({
				to: "/$id",
				params: { id },
				search: { book: true },
			});
		},
	});
}

export function readingTime(words: number) {
	const minutes = Math.max(1, Math.round(words / 230));
	return minutes < 60
		? `${minutes} min`
		: `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}
