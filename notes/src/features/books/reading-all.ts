import { useSuspenseQueries } from "@tanstack/react-query";
import type { BookContents } from "./book";
import { readingStateQueryOptions } from "./reading-state";

export type Shelf = "reading" | "saved" | "following" | "finished";

export type ShelfBook = {
	contents: BookContents;
	/** When you last read it; 0 when you have not started. */
	at: number;
	percent: number;
	finished: boolean;
	liked: boolean;
	/** The chapter you are at, when you have started. */
	chapter: string | null;
};

/** Every book with how far you are in it, read from the sealed reading state. */
export function useReadingAll(books: BookContents[]): ShelfBook[] {
	const states = useSuspenseQueries({
		queries: books.map(({ book }) => readingStateQueryOptions(book.id)),
	});
	return books.map((contents, i) => {
		const state = states[i]?.data;
		const total = contents.chapters.length;
		const done = contents.chapters.filter((c) =>
			state?.finished.includes(c.note.id),
		).length;
		return {
			contents,
			// Liking a book also saves its state; only a place or a finished chapter counts as reading.
			at:
				state?.position || state?.finished.length ? (state.updatedAt ?? 0) : 0,
			percent: total ? Math.round((done / total) * 100) : 0,
			finished: total > 0 && done === total,
			liked: state?.liked === true,
			chapter:
				contents.chapters.find((c) => c.note.id === state?.position?.chapterId)
					?.note.name ?? null,
		};
	});
}

/** Which books sit on a shelf. Following fills as those features arrive. */
export function onShelf<
	T extends { at: number; finished: boolean; liked: boolean },
>(shelf: Shelf, all: T[]): T[] {
	if (shelf === "reading") return all.filter((b) => b.at > 0 && !b.finished);
	if (shelf === "finished") return all.filter((b) => b.finished);
	if (shelf === "saved") return all.filter((b) => b.liked);
	return [];
}

export type Recommendation = { item: ShelfBook; reason: string };

const tagsOf = (b: ShelfBook) =>
	new Set(b.contents.chapters.flatMap((c) => c.note.tags));

const titleOfBook = (b: ShelfBook) =>
	b.contents.book.book?.title || b.contents.book.name;

/**
 * What to put in front of you: books you have not opened, led by the ones that
 * share tags with what you read last, then the newest. When fewer than the
 * What you are in the middle of is never recommended; it lives under Continue.
 */
export function recommend(all: ShelfBook[], limit = 2): Recommendation[] {
	const last = all.filter((b) => b.at > 0).sort((a, b) => b.at - a.at)[0];
	const lastTags = last ? tagsOf(last) : new Set<string>();
	return all
		.filter((b) => b.at === 0)
		.map((item) => {
			const shared = [...tagsOf(item)].filter((t) => lastTags.has(t)).length;
			return {
				item,
				shared,
				reason:
					shared > 0 && last
						? `Because you read ${titleOfBook(last)}`
						: "New on your shelf",
			};
		})
		.sort(
			(a, b) =>
				b.shared - a.shared ||
				b.item.contents.book.updatedAt - a.item.contents.book.updatedAt,
		)
		.slice(0, limit)
		.map(({ item, reason }) => ({ item, reason }));
}

/**
 * Always up to `limit` picks while the library has that many books: the
 * recommendations first, then the rest of the library, books you are least
 * far into before those you are nearly through, so both cards are books to open.
 */
export function recommendPair(all: ShelfBook[], limit = 2): Recommendation[] {
	const picks = recommend(all, limit);
	if (picks.length >= limit) return picks;
	const used = new Set(picks.map((p) => p.item.contents.book.id));
	const rest = all
		.filter((b) => !used.has(b.contents.book.id) && !b.finished)
		.sort((a, b) => a.percent - b.percent || b.at - a.at)
		.map((item) => ({ item, reason: "From your library" }));
	return [...picks, ...rest].slice(0, limit);
}

export const titleOf = (item: ShelfBook) =>
	item.contents.book.book?.title || item.contents.book.name;

export const TABS = [
	["all", "All"],
	["reading", "Reading"],
	["saved", "Saved"],
	["finished", "Finished"],
] as const;
export type Tab = (typeof TABS)[number][0];
export const IDS = TABS.map(([id]) => id) as readonly string[];
