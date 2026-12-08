import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { Text } from "@passui/react/text";
import { useQueries } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useBooks } from "@/features/books/book";
import { BookCard } from "@/features/books/book-card";
import { NewBook } from "@/features/books/new-book";
import { readingStateSchema } from "@/features/books/reading-state";
import { invokeCommand } from "@/lib/platform";

export const Route = createFileRoute("/_notes/books/")({
	staticData: { title: "Library" },
	component: RouteComponent,
});

/** Your books, in the same window as your notes: where you stopped, then everything. */
function RouteComponent() {
	const { data: books = [] } = useBooks();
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
	const started = books
		.map((contents, i) => ({ contents, at: states[i]?.data?.updatedAt ?? 0 }))
		.filter((b) => b.at > 0)
		.sort((a, b) => b.at - a.at);

	if (books.length === 0)
		return (
			<section className="grid gap-4 p-4">
				<Empty>
					<EmptyHeader>
						<EmptyTitle>Your library is empty</EmptyTitle>
						<EmptyDescription>
							Start a book, or turn a folder of notes into one from its menu.
						</EmptyDescription>
					</EmptyHeader>
				</Empty>
				<div className="flex justify-center">
					<NewBook />
				</div>
			</section>
		);

	return (
		<section className="grid gap-6 p-4">
			{started.length > 0 && (
				<div className="grid gap-3">
					<Text as="h2" weight="semibold">
						Continue reading
					</Text>
					<div className="grid grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-4">
						{started.map(({ contents }) => (
							<BookCard key={contents.book.id} contents={contents} />
						))}
					</div>
				</div>
			)}
			<div className="grid gap-3">
				<div className="flex items-center justify-between">
					<Text as="h2" weight="semibold">
						All books
					</Text>
					<NewBook />
				</div>
				<div className="grid grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-4">
					{books.map((contents) => (
						<BookCard key={contents.book.id} contents={contents} />
					))}
				</div>
			</div>
		</section>
	);
}
