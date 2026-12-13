import { Text } from "@passui/react/text";
import { useSuspenseQueries } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { LibraryActions } from "@/components/books/library-actions";
import { PublicationCard } from "@/components/books/publication-card";
import { useLibrary } from "@/features/books/library";
import { readingStateQueryOptions } from "@/features/books/reading-state";
export const Route = createFileRoute("/_notes/books/")({
	staticData: { title: "Books" },
	component: RouteComponent,
});
function RouteComponent() {
	const { data } = useLibrary();
	const states = useSuspenseQueries({
		queries: data.entries.map((e) => readingStateQueryOptions(e.id)),
	});
	const books = data.entries.map((entry, i) => ({
		entry,
		state: states[i].data,
	}));
	const recent = books
		.filter((b) => b.state.position)
		.sort((a, b) => b.state.updatedAt - a.state.updatedAt);
	return (
		<section className="mx-auto flex w-full max-w-6xl flex-col gap-7 px-4 pt-4 pb-24 sm:px-6">
			<LibraryActions />
			{!books.length ? (
				<div className="flex flex-col items-center gap-3 rounded-2xl bg-paper px-5 py-12 text-center">
					<Text size="title3" weight="semibold">
						Your next read starts here
					</Text>
					<Text tone="secondary" className="max-w-sm whitespace-normal">
						Import a book you already have, or discover books from your sources.
						Your reading library stays separate from your notes.
					</Text>
					<Link
						to="/books/store"
						className="rounded-full bg-accent px-4 py-2 text-footnote text-on-accent no-underline"
					>
						Discover books
					</Link>
				</div>
			) : (
				<>
					{recent.length > 0 && (
						<section className="flex flex-col gap-3">
							<Text size="title3" weight="semibold">
								Continue reading
							</Text>
							<div className="books-library-grid">
								{recent.slice(0, 6).map(({ entry, state }) => (
									<PublicationCard
										key={entry.id}
										entry={entry}
										progress={Math.round((state.position?.ratio ?? 0) * 100)}
									/>
								))}
							</div>
						</section>
					)}
					<section className="flex flex-col gap-3">
						<div className="flex items-center justify-between">
							<Text size="title3" weight="semibold">
								Recently added
							</Text>
							<Link to="/books/library" className="text-footnote text-accent">
								See all
							</Link>
						</div>
						<div className="books-library-grid">
							{[...books]
								.sort((a, b) => b.entry.addedAt - a.entry.addedAt)
								.slice(0, 12)
								.map(({ entry }) => (
									<PublicationCard key={entry.id} entry={entry} />
								))}
						</div>
					</section>
				</>
			)}
		</section>
	);
}
