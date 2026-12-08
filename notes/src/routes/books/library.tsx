import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { createFileRoute } from "@tanstack/react-router";
import { useBooks } from "@/features/books/book";
import { BookCard } from "@/features/books/book-card";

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
			{books.map((contents) => (
				<BookCard key={contents.book.id} contents={contents} />
			))}
		</section>
	);
}
