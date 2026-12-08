import { useQueries } from "@tanstack/react-query";
import { invokeCommand } from "@/lib/platform";
import type { BookContents } from "./book";
import { readingStateSchema } from "./reading-state";

export type Shelf =
	| "reading"
	| "listening"
	| "saved"
	| "following"
	| "finished";

export type ShelfBook = {
	contents: BookContents;
	/** When you last read it; 0 when you have not started. */
	at: number;
	percent: number;
	finished: boolean;
	/** The chapter you are at, when you have started. */
	chapter: string | null;
};

/** Every book with how far you are in it, read from the sealed reading state. */
export function useReadingAll(books: BookContents[]): ShelfBook[] {
	const states = useQueries({
		queries: books.map(({ book }) => ({
			queryKey: ["reading", book.id],
			queryFn: async () =>
				readingStateSchema.parse(
					(await invokeCommand<unknown>("reading_state_get", {
						args: { bookId: book.id },
						fallback: null,
					})) ?? {},
				),
			staleTime: Number.POSITIVE_INFINITY,
		})),
	});
	return books.map((contents, i) => {
		const state = states[i]?.data;
		const total = contents.chapters.length;
		const done = contents.chapters.filter((c) =>
			state?.finished.includes(c.note.id),
		).length;
		return {
			contents,
			at: state?.updatedAt ?? 0,
			percent: total ? Math.round((done / total) * 100) : 0,
			finished: total > 0 && done === total,
			chapter:
				contents.chapters.find((c) => c.note.id === state?.position?.chapterId)
					?.note.name ?? null,
		};
	});
}

/** Which books sit on a shelf. Listening, Saved and Following fill as those features arrive. */
export function onShelf(shelf: Shelf, all: ShelfBook[]): ShelfBook[] {
	if (shelf === "reading") return all.filter((b) => b.at > 0 && !b.finished);
	if (shelf === "finished") return all.filter((b) => b.finished);
	return [];
}
