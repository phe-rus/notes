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
import { readingStateSchema } from "@/features/books/reading-state";
import { invokeCommand } from "@/lib/platform";

export const Route = createFileRoute("/books/home")({
	component: RouteComponent,
});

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
			<section className="p-4">
				<Empty>
					<EmptyHeader>
						<EmptyTitle>Nothing to read yet</EmptyTitle>
						<EmptyDescription>
							Make a folder into a book from its menu in Notes, then pick up
							where you stopped here.
						</EmptyDescription>
					</EmptyHeader>
				</Empty>
			</section>
		);

	return (
		<section className="grid gap-4 p-4">
			<Text as="h2" weight="semibold">
				Continue reading
			</Text>
			{started.length === 0 ? (
				<Text className="text-muted-foreground">
					Open a book from your library and it will wait for you here.
				</Text>
			) : (
				<div className="grid grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-4">
					{started.map(({ contents }) => (
						<BookCard key={contents.book.id} contents={contents} />
					))}
				</div>
			)}
		</section>
	);
}
