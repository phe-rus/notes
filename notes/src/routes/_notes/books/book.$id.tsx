import { BookIcon } from "@passui/icons/book";
import { HeadphonesIcon } from "@passui/icons/headphones";
import { StarIcon } from "@passui/icons/star";
import { Button } from "@passui/react/button";
import { cn } from "@passui/react/cn";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { Text } from "@passui/react/text";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { BookActions } from "@/components/books/book-actions";
import { BookChapters } from "@/components/books/book-chapters";
import { CatalogueItem } from "@/components/books/catalogue-item";
import { PublicationCover } from "@/components/books/publication-cover";
import { BOOKS_PAGE } from "@/components/books/styles";
import { readingTime } from "@/features/books/book";
import type { CatalogItem } from "@/features/books/library";
import {
	publicationQueryOptions,
	publicationSourceName,
	useLibrary,
} from "@/features/books/library";
import { usePublicationShelves } from "@/features/books/publication-shelves";

export const Route = createFileRoute("/_notes/books/book/$id")({
	staticData: { title: "Book" },
	// Where you came from (an author), so the way back is the way you came.
	validateSearch: z.object({
		from: z.string().optional(),
		source: z.string().optional(),
	}),
	component: RouteComponent,
});

/** About 230 words a minute, spoken as hours and minutes. */

/**
 * A book's own page, for reading: the cover, the title and author, Read and
 * Listen, the story and the facts, then the chapters. Like and Share live in
 * the header, with the way back to the Library.
 */
function RouteComponent() {
	const { source } = Route.useSearch();
	return source ? <SourceBook sourceId={source} /> : <LibraryBook />;
}

function SourceBook({ sourceId }: { sourceId: string }) {
	const { id } = Route.useParams();
	const { data: library } = useLibrary();
	const client = useQueryClient();
	const source = library.sources.find((source) => source.id === sourceId);
	if (!source)
		return (
			<article className="p-4">
				This book source is no longer available.
			</article>
		);
	const item = client.getQueryData<CatalogItem>([
		"book-catalogue-preview",
		sourceId,
		id,
	]) ?? {
		remoteId: id,
		title: "",
		author: "",
		description: "",
		canonicalUrl: null,
		downloadUrl: null,
		previewUrl: null,
		licence: { statement: "", evidenceUrl: null, grant: null },
	};
	return (
		<CatalogueItem key={`${sourceId}:${id}`} source={source} item={item} />
	);
}

function LibraryBook() {
	const { id } = Route.useParams();
	const { from } = Route.useSearch();
	const { data } = useSuspenseQuery(publicationQueryOptions(id));
	const [more, setMore] = useState(false);
	const [item] = usePublicationShelves(data ? [data] : []);
	const { data: library } = useLibrary();

	if (!data || !item)
		return (
			<article className="p-4">
				<Empty>
					<EmptyHeader>
						<EmptyTitle>This book is not available</EmptyTitle>
						<EmptyDescription>
							The reader opens books from your library.
						</EmptyDescription>
					</EmptyHeader>
				</Empty>
			</article>
		);

	const { chapters, words, title, author, description, language } = data;
	const kind =
		data.format === "manuscript"
			? "Private preview"
			: data.format.toUpperCase();
	const started = item.at > 0 && !item.finished;
	const others = author
		? library.entries.filter((e) => e.author === author && e.id !== id)
		: [];
	const volumes = new Set(
		chapters.flatMap((c) => (c.volume ? [c.volume.id] : [])),
	).size;
	const facts = [
		["Source", publicationSourceName(data, library.sources)],
		["Kind", kind],
		[
			"Length",
			data.format === "pdf"
				? `${chapters.length.toLocaleString()} pages`
				: `${words.toLocaleString()} words · ${readingTime(words)}`,
		],
		[
			data.format === "pdf" ? "Pages" : "Chapters",
			volumes > 0
				? `${chapters.length.toLocaleString()} in ${volumes} volumes`
				: chapters.length.toLocaleString(),
		],
		["Language", language],
	].filter((f): f is [string, string] => Boolean(f[1]));

	return (
		<article className={cn(BOOKS_PAGE, "gap-9")}>
			<div className="grid items-start gap-6 md:grid-cols-[9rem_1fr]">
				<PublicationCover entry={data} feature className="w-36" />
				<div className="grid min-w-0 gap-2">
					<h1 className="m-0 font-serif text-2xl leading-tight font-medium">
						{title}
					</h1>
					{author && (
						<Link
							to="/books/author/$name"
							params={{ name: author }}
							className="w-fit text-subheadline font-medium text-accent-text no-underline"
						>
							{author}
						</Link>
					)}
					<div className="flex flex-wrap items-center gap-2 pt-1.5">
						<Link
							to="/books/read/$id"
							params={{ id }}
							search={{ from, c: item.finished ? chapters[0]?.id : undefined }}
							className={cn(
								"inline-flex h-8 items-center gap-1.5 rounded-full bg-accent px-3.5",
								"text-footnote font-semibold text-on-accent no-underline shadow-sm",
							)}
						>
							<BookIcon className="size-3.5" />
							{started
								? `Continue · ${item.chapter}`
								: item.finished
									? "Read again"
									: "Read"}
						</Link>
						<Button
							variant="secondary"
							disabled
							title="Narration is coming"
							className="h-8 rounded-full px-3.5 text-footnote"
						>
							<HeadphonesIcon className="size-3.5" />
							Listen
						</Button>
						<BookActions id={id} title={title} large />
					</div>

					{description ? (
						<div className="max-w-prose pt-1.5 font-serif text-subheadline leading-relaxed text-label">
							<p className={more ? "m-0" : "m-0 line-clamp-3"}>{description}</p>
							{description.length > 180 && !more && (
								<button
									type="button"
									onClick={() => setMore(true)}
									className="border-0 bg-transparent p-0 text-footnote font-semibold text-accent-text"
								>
									more
								</button>
							)}
						</div>
					) : null}

					<div className="m-0 flex flex-wrap gap-x-6 gap-y-2 pt-2">
						{facts.map(([label, value]) => (
							<div key={label} className="grid gap-px">
								<span className="text-caption text-label-secondary">
									{label}
								</span>
								<span className="text-footnote">{value}</span>
							</div>
						))}
					</div>
				</div>
			</div>

			<section className="grid gap-2">
				<div className="flex items-baseline gap-3">
					<h2 className="m-0 font-serif text-lg font-medium">
						{data.format === "pdf" ? "Pages" : "Chapters"}
					</h2>
					<Text size="caption" tone="secondary">
						{chapters.length.toLocaleString()}
					</Text>
				</div>
				<BookChapters bookId={id} chapters={chapters} from={from} />
			</section>

			{others.length > 0 && author && (
				<section className="grid gap-3">
					<div className="flex items-baseline justify-between gap-3">
						<h2 className="m-0 font-serif text-lg font-medium">
							More by {author}
						</h2>
						<Link
							to="/books/author/$name"
							params={{ name: author }}
							className="text-footnote font-semibold text-accent-text no-underline"
						>
							See all
						</Link>
					</div>
					<div className="books-grid grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] max-md:grid-cols-3 gap-4">
						{others.slice(0, 6).map((other) => (
							<Link
								key={other.id}
								to="/books/book/$id"
								params={{ id: other.id }}
								search={{ from: author }}
								className="grid content-start gap-1.5 no-underline"
							>
								<PublicationCover entry={other} />
								<Text size="footnote" weight="semibold" truncate>
									{other.title}
								</Text>
							</Link>
						))}
					</div>
				</section>
			)}

			<section className="grid gap-2">
				<h2 className="m-0 font-serif text-lg font-medium">
					Ratings &amp; reviews
				</h2>
				<div className="flex items-center gap-3">
					<span className="flex gap-0.5 text-accent-text" aria-hidden="true">
						{[1, 2, 3, 4, 5].map((n) => (
							<StarIcon key={n} className="size-3.5 opacity-40" />
						))}
					</span>
					<Text size="caption" tone="secondary">
						Ratings are not available for this edition.
					</Text>
				</div>
			</section>
		</article>
	);
}
