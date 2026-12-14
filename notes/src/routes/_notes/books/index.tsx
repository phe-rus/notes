import { ArrowDownIcon } from "@passui/icons/arrow-down";
import { PlayIcon } from "@passui/icons/play";
import { RefreshIcon } from "@passui/icons/refresh";
import { Button } from "@passui/react/button";
import { cn } from "@passui/react/cn";
import { Text } from "@passui/react/text";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { CatalogueCover } from "@/components/books/catalogue-cover";
import { DiscoveryHighlights } from "@/components/books/discovery-highlights";
import { PublicationCover } from "@/components/books/publication-cover";
import { Featured, NextUp } from "@/components/books/recommendations";
import { BOOKS_PAGE } from "@/components/books/styles";
import { useOpenCatalogueBook } from "@/features/books/catalogue";
import { useBookDiscovery } from "@/features/books/discovery";
import { useLibrary } from "@/features/books/library";
import {
	recommendPublications,
	usePublicationShelves,
} from "@/features/books/publication-shelves";
import { usePullToRefresh } from "@/features/books/use-pull-to-refresh";

export const Route = createFileRoute("/_notes/books/")({
	staticData: { title: "Home" },
	component: RouteComponent,
});

/**
 * Books Home, as the design draws it. The cards on top are recommendations,
 * chosen for you; recent books follow, then discovery grouped by subject. A book
 * opens on its own page, never straight into the reader.
 */
function RouteComponent() {
	const { data: library } = useLibrary();
	const all = usePublicationShelves(library.entries);
	const reading = all
		.filter((book) => book.at > 0)
		.sort((a, b) => b.at - a.at)
		.slice(0, 8);
	const picks = recommendPublications(all);

	const sources = library.sources.filter(
		(source) => source.enabled && source.endpoint,
	);
	const [visibleGenres, setVisibleGenres] = useState(2);
	const {
		shelves: discovery,
		refresh,
		refreshing,
		hasMore,
	} = useBookDiscovery(sources, visibleGenres);
	const pull = usePullToRefresh(refresh);
	const more = useRef<HTMLDivElement>(null);
	useEffect(() => {
		if (!hasMore || refreshing || !more.current || !sources.length) return;
		const observer = new IntersectionObserver(
			([entry]) => {
				if (!entry.isIntersecting) return;
				observer.disconnect();
				setVisibleGenres((count) => count + 2);
			},
			{ rootMargin: "240px" },
		);
		observer.observe(more.current);
		return () => observer.disconnect();
	}, [hasMore, refreshing, visibleGenres, sources.length]);
	const highlights = [
		...new Map(
			discovery
				.flatMap((genre) => genre.books)
				.map((book) => [`${book.source.id}:${book.item.remoteId}`, book]),
		).values(),
	].slice(0, 2);
	const openCatalogue = useOpenCatalogueBook();

	return (
		<section ref={pull.ref} className={cn(BOOKS_PAGE, "gap-7")}>
			{(pull.pull > 0 || pull.refreshing) && (
				<div
					role="status"
					className="grid place-items-center overflow-hidden text-label-secondary"
					style={{ height: pull.refreshing ? 32 : pull.pull }}
				>
					{pull.refreshing ? (
						<RefreshIcon className="size-4 motion-safe:animate-spin" />
					) : (
						<ArrowDownIcon
							className="size-4 transition-transform duration-150 motion-reduce:transition-none"
							style={{ transform: pull.ready ? "rotate(180deg)" : "none" }}
						/>
					)}
					<span className="sr-only">
						{pull.refreshing
							? "Refreshing…"
							: pull.ready
								? "Release to refresh"
								: "Pull to refresh"}
					</span>
				</div>
			)}
			{picks.length === 0 && (
				<DiscoveryHighlights
					books={highlights}
					onSelect={(book) => openCatalogue(book.source, book.item)}
				/>
			)}
			{picks.length > 0 && (
				<div
					className={
						picks.length > 1
							? cn(
									"books-feature-strip books-edge-fade flex snap-x snap-proximity gap-3 overflow-x-auto",
									"pb-2",
									"lg:grid lg:grid-cols-[1.9fr_1fr] lg:overflow-visible lg:pb-0",
								)
							: "grid gap-3"
					}
				>
					{picks[0] && <Featured pick={picks[0]} />}
					{picks[1] && <NextUp pick={picks[1]} />}
				</div>
			)}

			<h2 className="m-0 font-serif text-xl font-medium">Recents</h2>
			{reading.length === 0 && (
				<Text size="footnote" tone="secondary">
					Books you start reading appear here.
				</Text>
			)}
			{reading.length > 0 && (
				<div className="grid gap-4">
					<section
						aria-label="Recent books"
						className={cn(
							"books-continue-strip books-edge-fade flex snap-x snap-proximity gap-6 overflow-x-auto",
							"pb-2",
						)}
					>
						{reading.map((item) => (
							<div
								key={item.entry.id}
								className={cn(
									"grid w-[min(85vw,20rem)] min-w-0 shrink-0 snap-start grid-cols-[1fr_auto] items-center",
									"gap-3",
								)}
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
											{item.chapter
												? `${item.chapter} · ${item.percent}%`
												: "Not started"}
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

			<section aria-label="Book categories" className="grid gap-5">
				{discovery.map((genre) => (
					<section
						key={genre.subject}
						aria-label={genre.title}
						className="grid gap-4"
					>
						<h3 className="m-0 font-serif text-lg font-medium">
							{genre.title}
						</h3>
						{genre.loading && !genre.books.length && (
							<Text size="footnote" tone="secondary" role="status">
								Loading books…
							</Text>
						)}
						{genre.error && (
							<div className="flex items-center gap-3">
								<Text size="footnote" tone="secondary">
									Some books could not be loaded.
								</Text>
								<Button size="sm" variant="secondary" onClick={genre.retry}>
									Try again
								</Button>
							</div>
						)}
						<section
							className={cn(
								"books-edge-fade flex min-w-0 snap-x snap-proximity gap-4 overflow-x-auto",
								"px-3 py-2",
							)}
							aria-label={`${genre.title} books`}
						>
							{genre.books.map((book) => (
								<button
									key={`${book.source.id}:${book.item.remoteId}`}
									type="button"
									onClick={() => openCatalogue(book.source, book.item)}
									className={cn(
										"grid w-28 min-w-0 shrink-0 snap-start content-start gap-2",
										"text-start sm:w-32",
									)}
								>
									<CatalogueCover source={book.source} item={book.item} />
									<span className="truncate text-subheadline font-semibold">
										{book.item.title}
									</span>
									<span className="truncate text-footnote text-label-secondary">
										{book.item.author}
									</span>
									<span className="text-caption text-label-secondary">
										{book.source.name}
									</span>
								</button>
							))}
						</section>
						{!genre.loading &&
							!genre.error &&
							!genre.books.length &&
							sources.length > 0 && (
								<Text size="footnote" tone="secondary">
									No books in this category yet.
								</Text>
							)}
					</section>
				))}
				{hasMore && sources.length > 0 && (
					<div
						ref={more}
						role="status"
						className="flex min-h-10 justify-center text-caption text-label-secondary"
					>
						{refreshing ? "Loading more…" : ""}
					</div>
				)}
				{sources.length === 0 && (
					<Text size="footnote" tone="secondary">
						Discovery is unavailable while your sources are disabled.
					</Text>
				)}
			</section>
		</section>
	);
}

/** The lead recommendation: its cover on a wash of its own colour. The whole card opens the book page. */

/** The second recommendation, on a deep wash of its colour. */
