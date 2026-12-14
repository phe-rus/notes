import { PlayIcon } from "@passui/icons/play";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { Text } from "@passui/react/text";
import { createFileRoute, Link } from "@tanstack/react-router";
import { PublicationCard } from "@/components/books/publication-card";
import { PublicationCover } from "@/components/books/publication-cover";
import { Featured, NextUp } from "@/components/books/recommendations";
import { BOOKS_PAGE } from "@/components/books/styles";
import { useLibrary } from "@/features/books/library";
import {
	recommendPublications,
	usePublicationShelves,
} from "@/features/books/publication-shelves";
import { onShelf } from "@/features/books/reading-all";

export const Route = createFileRoute("/_notes/books/")({
	staticData: { title: "Home" },
	component: RouteComponent,
});

/** The ink on the pastel feature card, the same in light and dark. */

/**
 * Books Home, as the design draws it. The cards on top are recommendations,
 * chosen for you; where you stopped is under Continue; then your shelf. A book
 * opens on its own page, never straight into the reader.
 */
function RouteComponent() {
	const { data: library } = useLibrary();
	const all = usePublicationShelves(library.entries);
	const reading = onShelf("reading", all)
		.slice()
		.sort((a, b) => b.at - a.at);
	const picks = recommendPublications(all);

	if (all.length === 0)
		return (
			<section className="grid p-4">
				<Empty>
					<EmptyHeader>
						<EmptyTitle>Nothing to read yet</EmptyTitle>
						<EmptyDescription>
							Import a book from Library to start reading.
						</EmptyDescription>
					</EmptyHeader>
				</Empty>
			</section>
		);

	return (
		<section className={`${BOOKS_PAGE} gap-7`}>
			<div
				className={
					picks.length > 1
						? "books-feature-strip flex snap-x snap-proximity gap-3 overflow-x-auto pb-2 lg:grid lg:grid-cols-[1.9fr_1fr] lg:overflow-visible lg:pb-0"
						: "grid gap-3"
				}
			>
				{picks[0] && <Featured pick={picks[0]} />}
				{picks[1] && <NextUp pick={picks[1]} />}
			</div>

			{reading.length > 0 && (
				<div className="grid gap-4">
					<div className="flex items-baseline gap-3">
						<h2 className="m-0 font-serif text-xl font-medium">Continue</h2>
						<Text size="footnote" tone="secondary">
							Pick up where you left off
						</Text>
					</div>
					<section
						aria-label="Continue reading"
						className="books-continue-strip flex snap-x snap-proximity gap-6 overflow-x-auto pb-2"
					>
						{reading.map((item) => (
							<div
								key={item.entry.id}
								className="grid w-[min(85vw,20rem)] min-w-0 shrink-0 snap-start grid-cols-[1fr_auto] items-center gap-3"
							>
								<Link
									to="/books/book/$id"
									params={{ id: item.entry.id }}
									className="grid min-w-0 grid-cols-[auto_1fr] items-center gap-3 no-underline"
								>
									<PublicationCover entry={item.entry} small className="w-11" />
									<div className="grid min-w-0 gap-1">
										<Text
											as="span"
											className="truncate font-serif text-base leading-tight"
										>
											{item.entry.title}
										</Text>
										<Text size="caption" tone="secondary" truncate>
											{item.chapter} · {item.percent}%
										</Text>
										<div className="h-[3px] overflow-hidden rounded-full bg-separator">
											<div
												className="h-full rounded-full bg-accent"
												style={{ width: `${Math.max(item.percent, 2)}%` }}
											/>
										</div>
									</div>
								</Link>
								<Link
									to="/books/read/$id"
									params={{ id: item.entry.id }}
									aria-label={`Continue ${item.entry.title}`}
									className="grid size-8 shrink-0 place-items-center rounded-full bg-accent text-on-accent"
								>
									<PlayIcon className="size-3.5" />
								</Link>
							</div>
						))}
					</section>
				</div>
			)}

			<div className="grid gap-4">
				<div className="flex items-baseline justify-between gap-3">
					<h2 className="m-0 font-serif text-xl font-medium">Your books</h2>
					<Link
						to="/books/library"
						className="text-footnote text-accent-text no-underline"
					>
						See all
					</Link>
				</div>
				<div className="books-grid grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] max-md:grid-cols-3 gap-x-3 gap-y-5">
					{all.map((item) => (
						<PublicationCard key={item.entry.id} item={item} />
					))}
				</div>
			</div>
		</section>
	);
}

/** The lead recommendation: its cover on a wash of its own colour. The whole card opens the book page. */

/** The second recommendation, on a deep wash of its colour. */
