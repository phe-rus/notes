import { Text } from "@passui/react/text";
import { Link } from "@tanstack/react-router";
import { BOOK_KINDS, type BookContents } from "./book";
import { useReadingValue } from "./reading-state";

/** A book in the library or on Home: cover, counts, and how far you are. */
export function BookCard({ contents }: { contents: BookContents }) {
	const { book, chapters, words } = contents;
	const state = useReadingValue(book.id);
	const done = chapters.filter((c) =>
		state?.finished.includes(c.note.id),
	).length;
	const percent = chapters.length
		? Math.round((done / chapters.length) * 100)
		: 0;
	const at = chapters.find((c) => c.note.id === state?.position?.chapterId);

	return (
		<Link
			to="/books/read/$id"
			params={{ id: book.id }}
			className="flex flex-col gap-2 rounded-xl p-2 hover:bg-muted/60"
		>
			<div className="flex aspect-[2/3] items-end rounded-lg bg-muted p-3 shadow-sm">
				<Text weight="semibold" className="line-clamp-4 font-serif">
					{book.book?.title}
				</Text>
			</div>
			<div className="h-1 overflow-hidden rounded-full bg-muted">
				<div
					className="h-full rounded-full bg-foreground/60"
					style={{ width: `${percent}%` }}
				/>
			</div>
			<Text size="footnote" className="text-muted-foreground">
				{BOOK_KINDS.find((k) => k.value === book.book?.kind)?.label} ·{" "}
				{chapters.length} {chapters.length === 1 ? "chapter" : "chapters"} ·{" "}
				{words.toLocaleString()} words
			</Text>
			<Text size="footnote" className="text-muted-foreground">
				{at ? `At ${at.note.name} · ${percent}% read` : "Not started"}
			</Text>
		</Link>
	);
}
