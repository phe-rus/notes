import { Text } from "@passui/react/text";
import { Link } from "@tanstack/react-router";
import { BookCover } from "./book-cover";
import type { ShelfBook } from "./reading-all";

/** A book in the library: cover, title, author, and how far you are. */
export function BookCard({ item }: { item: ShelfBook }) {
	const { book } = item.contents;
	const title = book.book?.title || book.name;
	const author = book.book?.penName;
	return (
		<Link
			to="/books/read/$id"
			params={{ id: book.id }}
			className="group grid content-start gap-2 no-underline"
		>
			<BookCover title={title} author={author} />
			<div className="grid gap-0.5">
				<Text size="subheadline" weight="semibold" truncate>
					{title}
				</Text>
				{author && (
					<Text size="footnote" tone="secondary" truncate>
						{author}
					</Text>
				)}
			</div>
			<div className="h-1 overflow-hidden rounded-full bg-fill">
				<div
					className={item.finished ? "h-full bg-success" : "h-full bg-accent"}
					style={{ width: `${item.finished ? 100 : item.percent}%` }}
				/>
			</div>
			<Text size="caption" tone="secondary">
				{item.finished
					? "Finished"
					: item.chapter
						? `${item.percent}% · ${item.chapter}`
						: "Not started"}
			</Text>
		</Link>
	);
}
