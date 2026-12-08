import type { BookContents } from "./book";

/** Authors are the pen names on books; the same name on two books is one author. */
export const authorOf = (c: BookContents) => c.book.book?.penName?.trim() || "";

export const sameAuthor = (a: string, b: string) =>
	a.localeCompare(b, undefined, { sensitivity: "base" }) === 0;

/** Every book by one author, newest work first. */
export function booksBy(books: BookContents[], name: string) {
	return books
		.filter((b) => authorOf(b) && sameAuthor(authorOf(b), name))
		.sort((a, b) => b.book.updatedAt - a.book.updatedAt);
}
