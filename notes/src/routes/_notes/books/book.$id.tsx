import { BookIcon } from "@passui/icons/book";
import { CheckmarkCircleIcon } from "@passui/icons/checkmark-circle";
import { HeadphonesIcon } from "@passui/icons/headphones";
import { StarIcon } from "@passui/icons/star";
import { Button } from "@passui/react/button";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { Text } from "@passui/react/text";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { booksBy } from "@/features/books/author";
import { BOOK_KINDS, useBook, useBooks } from "@/features/books/book";
import { BookActions } from "@/features/books/book-actions";
import { BookChapters } from "@/features/books/book-chapters";
import { BookCover } from "@/features/books/book-cover";
import { BookSetup } from "@/features/books/book-setup";
import { BOOKS_PAGE } from "@/features/books/books-page";
import { useReadingAll } from "@/features/books/reading-all";

export const Route = createFileRoute("/_notes/books/book/$id")({
	staticData: { title: "Library" },
	// Where you came from (an author), so the way back is the way you came.
	validateSearch: z.object({ from: z.string().optional() }),
	component: RouteComponent,
});

/** About 230 words a minute, spoken as hours and minutes. */
function readingTime(words: number) {
	const minutes = Math.max(1, Math.round(words / 230));
	return minutes < 60
		? `${minutes} min`
		: `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

/**
 * A book's own page, for reading: the cover, the title and author, Read and
 * Listen, the story and the facts, then the chapters. Like and Share live in
 * the header, with the way back to the Library.
 */
function RouteComponent() {
	const { id } = Route.useParams();
	const { from } = Route.useSearch();
	const { data } = useBook(id);
	const [more, setMore] = useState(false);
	const [editing, setEditing] = useState(false);
	const [item] = useReadingAll(data ? [data] : []);
	const { data: library = [] } = useBooks();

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

	const { book, chapters, words } = data;
	const config = book.book;
	const title = config?.title || book.name;
	const kind = BOOK_KINDS.find((k) => k.value === config?.kind)?.label;
	const started = item.at > 0 && !item.finished;
	const others = config?.penName
		? booksBy(library, config.penName).filter((b) => b.book.id !== id)
		: [];
	const volumes = new Set(
		chapters.flatMap((c) => (c.volume ? [c.volume.id] : [])),
	).size;
	const facts = [
		["Kind", kind],
		["Length", `${words.toLocaleString()} words · ${readingTime(words)}`],
		[
			"Chapters",
			volumes > 0
				? `${chapters.length.toLocaleString()} in ${volumes} volumes`
				: chapters.length.toLocaleString(),
		],
		["Language", config?.language],
	].filter((f): f is [string, string] => Boolean(f[1]));

	return (
		<article className={`${BOOKS_PAGE} gap-9`}>
			<div className="grid items-start gap-6 md:grid-cols-[9rem_1fr]">
				<BookCover
					title={title}
					author={config?.penName}
					feature
					className="w-36"
				/>
				<div className="grid min-w-0 gap-2">
					<h1 className="m-0 font-serif text-2xl leading-tight font-medium">
						{title}
					</h1>
					{config?.penName && (
						<Link
							to="/books/author/$name"
							params={{ name: config.penName }}
							className="w-fit text-subheadline font-medium text-accent-text no-underline"
						>
							{config.penName}
						</Link>
					)}
					<div className="flex flex-wrap items-center gap-2 pt-1.5">
						<Link
							to="/books/read/$id"
							params={{ id }}
							search={{ from }}
							className="inline-flex h-8 items-center gap-1.5 rounded-full bg-accent px-3.5 text-footnote font-semibold text-on-accent no-underline shadow-sm"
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

					{config?.synopsis ? (
						<div className="max-w-prose pt-1.5 font-serif text-subheadline leading-relaxed text-label">
							<p className={more ? "m-0" : "m-0 line-clamp-3"}>
								{config.synopsis}
							</p>
							{config.synopsis.length > 180 && !more && (
								<button
									type="button"
									onClick={() => setMore(true)}
									className="border-0 bg-transparent p-0 text-footnote font-semibold text-accent-text"
								>
									more
								</button>
							)}
						</div>
					) : (
						<button
							type="button"
							onClick={() => setEditing(true)}
							className="w-fit border-0 bg-transparent p-0 pt-1 text-footnote font-semibold text-accent-text"
						>
							Add a description
						</button>
					)}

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

					{config?.originality?.basis === "own" && (
						<div className="flex pt-1">
							<span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2 py-0.5 text-caption font-semibold text-success">
								<CheckmarkCircleIcon className="size-3" />
								Original
							</span>
						</div>
					)}
				</div>
			</div>

			<section className="grid gap-2">
				<div className="flex items-baseline gap-3">
					<h2 className="m-0 font-serif text-lg font-medium">Chapters</h2>
					<Text size="caption" tone="secondary">
						{chapters.length.toLocaleString()}
					</Text>
				</div>
				<BookChapters bookId={id} chapters={chapters} from={from} />
			</section>

			{others.length > 0 && config?.penName && (
				<section className="grid gap-3">
					<div className="flex items-baseline justify-between gap-3">
						<h2 className="m-0 font-serif text-lg font-medium">
							More by {config.penName}
						</h2>
						<Link
							to="/books/author/$name"
							params={{ name: config.penName }}
							className="text-footnote font-semibold text-accent-text no-underline"
						>
							See all
						</Link>
					</div>
					<div className="grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-4">
						{others.slice(0, 6).map((other) => (
							<Link
								key={other.book.id}
								to="/books/book/$id"
								params={{ id: other.book.id }}
								search={{ from: config.penName }}
								className="grid content-start gap-1.5 no-underline"
							>
								<BookCover
									title={other.book.book?.title || other.book.name}
									author={other.book.book?.penName}
								/>
								<Text size="footnote" weight="semibold" truncate>
									{other.book.book?.title || other.book.name}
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
						No ratings yet
					</Text>
				</div>
			</section>

			{editing && <BookSetup folder={book} onClose={() => setEditing(false)} />}
		</article>
	);
}
