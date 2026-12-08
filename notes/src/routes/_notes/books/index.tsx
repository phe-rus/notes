import { PlayIcon } from "@passui/icons/play";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { Text } from "@passui/react/text";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useBooks } from "@/features/books/book";
import { BookCard } from "@/features/books/book-card";
import { BookCover } from "@/features/books/book-cover";
import { onShelf, useReadingAll } from "@/features/books/reading-all";

export const Route = createFileRoute("/_notes/books/")({
	staticData: { title: "Home" },
	component: RouteComponent,
});

/** Books Home: pick up where you left off, then everything on your shelf. */
function RouteComponent() {
	const { data: books = [] } = useBooks();
	const all = useReadingAll(books);
	const reading = onShelf("reading", all)
		.slice()
		.sort((a, b) => b.at - a.at);

	if (all.length === 0)
		return (
			<section className="grid p-4">
				<Empty>
					<EmptyHeader>
						<EmptyTitle>Nothing to read yet</EmptyTitle>
						<EmptyDescription>
							Books you write or add appear here. Start one from Library.
						</EmptyDescription>
					</EmptyHeader>
				</Empty>
			</section>
		);

	return (
		<section className="mx-auto grid w-full max-w-5xl gap-10 px-8 pt-4 pb-10">
			{reading.length > 0 && (
				<div className="grid gap-4">
					<div className="flex items-baseline gap-3">
						<h2 className="m-0 font-serif text-3xl font-medium">Continue</h2>
						<Text size="subheadline" tone="secondary">
							Pick up where you left off
						</Text>
					</div>
					<div className="grid grid-cols-[repeat(auto-fill,minmax(20rem,1fr))] gap-6">
						{reading.map((item) => {
							const { book } = item.contents;
							const title = book.book?.title || book.name;
							return (
								<Link
									key={book.id}
									to="/books/read/$id"
									params={{ id: book.id }}
									className="flex items-center gap-4 no-underline"
								>
									<BookCover title={title} small className="w-14" />
									<div className="grid min-w-0 grow gap-1.5">
										<Text as="span" className="truncate font-serif text-lg">
											{title}
										</Text>
										<Text size="subheadline" tone="secondary" truncate>
											{item.chapter}
										</Text>
										<div className="h-1 overflow-hidden rounded-full bg-fill">
											<div
												className="h-full bg-accent"
												style={{ width: `${item.percent}%` }}
											/>
										</div>
									</div>
									<span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-accent-foreground">
										<PlayIcon className="size-4" />
									</span>
								</Link>
							);
						})}
					</div>
				</div>
			)}
			<div className="grid gap-4">
				<h2 className="m-0 font-serif text-3xl font-medium">Your books</h2>
				<div className="grid grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-x-5 gap-y-8">
					{all.map((item) => (
						<BookCard key={item.contents.book.id} item={item} />
					))}
				</div>
			</div>
		</section>
	);
}
