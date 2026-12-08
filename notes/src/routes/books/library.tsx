import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { Text } from "@passui/react/text";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BOOK_KINDS, useBooks } from "@/features/books/book";

export const Route = createFileRoute("/books/library")({
	component: RouteComponent,
});

function RouteComponent() {
	const { data: books = [] } = useBooks();

	if (books.length === 0)
		return (
			<section className="p-4">
				<Empty>
					<EmptyHeader>
						<EmptyTitle>Your library is empty</EmptyTitle>
						<EmptyDescription>
							Open a folder's menu in Notes and choose Make this a book. It
							shows up here.
						</EmptyDescription>
					</EmptyHeader>
				</Empty>
			</section>
		);

	return (
		<section className="grid grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-4 p-4">
			{books.map(({ book, chapters, words }) => (
				<Link
					key={book.id}
					to="/books/book/$id"
					params={{ id: book.id }}
					className="flex flex-col gap-2 rounded-xl p-2 hover:bg-muted/60"
				>
					<div className="flex aspect-[2/3] items-end rounded-lg bg-muted p-3 shadow-sm">
						<Text weight="semibold" className="line-clamp-4 font-serif">
							{book.book?.title}
						</Text>
					</div>
					<Text size="footnote" className="text-muted-foreground">
						{BOOK_KINDS.find((k) => k.value === book.book?.kind)?.label} ·{" "}
						{chapters.length} {chapters.length === 1 ? "chapter" : "chapters"} ·{" "}
						{words.toLocaleString()} words
					</Text>
				</Link>
			))}
		</section>
	);
}
