import { tagHue } from "@notables/kernel/utils/tag-hue";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { Text } from "@passui/react/text";
import { createFileRoute, Link } from "@tanstack/react-router";
import { PublicationCard } from "@/components/books/publication-card";
import { BOOKS_PAGE } from "@/components/books/styles";
import { useLibrary } from "@/features/books/library";
import { usePublicationShelves } from "@/features/books/publication-shelves";

export const Route = createFileRoute("/_notes/books/author/$name")({
	staticData: { title: "Library" },
	component: RouteComponent,
});

/** An author: who they are in your library, their books, and what changed last. */
function RouteComponent() {
	const day = new Intl.DateTimeFormat(undefined, {
		month: "short",
		day: "numeric",
	});

	const { name } = Route.useParams();
	const { data: library } = useLibrary();
	const books = library.entries.filter(
		(e) => e.author.toLocaleLowerCase() === name.toLocaleLowerCase(),
	);
	const items = usePublicationShelves(books);
	const chapters = books.flatMap((b) =>
		b.chapters.map((c) => ({ note: c, book: b })),
	);
	const words = books.reduce((sum, b) => sum + b.words, 0);
	const updates = chapters
		.filter((c) => c.note.updatedAt !== undefined)
		.slice()
		.sort((a, b) => (b.note.updatedAt ?? 0) - (a.note.updatedAt ?? 0))
		.slice(0, 6);
	const hue = tagHue(name);

	if (books.length === 0)
		return (
			<section className={`${BOOKS_PAGE} gap-4`}>
				<Empty>
					<EmptyHeader>
						<EmptyTitle>No books by {name}</EmptyTitle>
						<EmptyDescription>
							Books by this author in your library appear here.
						</EmptyDescription>
					</EmptyHeader>
				</Empty>
			</section>
		);

	return (
		<section className={`${BOOKS_PAGE} gap-9`}>
			<div className="flex items-center gap-5">
				<span
					className="grid size-20 shrink-0 place-items-center rounded-full font-serif text-3xl text-white shadow-md"
					style={{
						backgroundImage: `linear-gradient(145deg, hsl(${hue} 60% 62%), hsl(${hue} 55% 42%))`,
					}}
					aria-hidden="true"
				>
					{name.slice(0, 1).toUpperCase()}
				</span>
				<div className="grid min-w-0 gap-2">
					<h1 className="m-0 font-serif text-2xl leading-tight font-medium">
						{name}
					</h1>
					<div className="flex flex-wrap gap-x-6 gap-y-1">
						{[
							[books.length, books.length === 1 ? "Book" : "Books"],
							[chapters.length, "Chapters"],
							[words, "Words"],
						].map(([value, label]) => (
							<span key={label} className="grid gap-px">
								<span className="text-subheadline font-semibold">
									{Number(value).toLocaleString()}
								</span>
								<span className="text-caption text-label-secondary">
									{label}
								</span>
							</span>
						))}
					</div>
				</div>
			</div>

			<section className="grid gap-3">
				<h2 className="m-0 font-serif text-lg font-medium">Books by {name}</h2>
				<div className="books-grid grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] max-md:grid-cols-3 gap-4">
					{items.map((item) => (
						<PublicationCard key={item.entry.id} item={item} from={name} />
					))}
				</div>
			</section>

			<section className="grid gap-1">
				<h2 className="m-0 pb-1 font-serif text-lg font-medium">Updates</h2>
				{updates.map(({ note, book }) => (
					<Link
						key={note.id}
						to="/books/read/$id"
						params={{ id: book.id }}
						search={{ c: note.id, from: name }}
						className="flex items-baseline justify-between gap-3 border-b border-separator py-2.5 no-underline"
					>
						<Text as="span" size="subheadline" truncate>
							{note.title} · {book.title}
						</Text>
						<Text as="span" size="caption" tone="secondary">
							{day.format(note.updatedAt ?? book.addedAt)}
						</Text>
					</Link>
				))}
			</section>
		</section>
	);
}
