import { tagHue } from "@notables/kernel/utils/tag-hue";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { Select } from "@passui/react/select";
import { Tabs, TabsList, TabsTrigger } from "@passui/react/tabs";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { BookCard } from "@/components/books/book-card";
import { NewBook } from "@/components/books/new-book";
import { BOOKS_PAGE } from "@/components/books/styles";
import { useBooks } from "@/features/books/book";
import type { Tab } from "@/features/books/reading-all";
import {
	IDS,
	onShelf,
	type Shelf,
	TABS,
	useReadingAll,
} from "@/features/books/reading-all";

export const Route = createFileRoute("/_notes/books/library")({
	staticData: { title: "Library" },
	validateSearch: (
		search: Record<string, unknown>,
	): { shelf?: Tab; tag?: string } => ({
		tag: typeof search.tag === "string" ? search.tag : undefined,
		shelf:
			typeof search.shelf === "string" && IDS.includes(search.shelf)
				? (search.shelf as Tab)
				: undefined,
	}),
	component: RouteComponent,
});

/** Every book you have, in tabs by where you are with it. */
function RouteComponent() {
	const { shelf = "all", tag } = Route.useSearch();
	const navigate = Route.useNavigate();
	const [sort, setSort] = useState("recent");
	const { data: books = [] } = useBooks();
	const all = useReadingAll(books);
	const shown = (shelf === "all" ? all : onShelf(shelf as Shelf, all))
		.filter(
			(b) => !tag || b.contents.chapters.some((c) => c.note.tags.includes(tag)),
		)
		.slice()
		.sort((a, b) =>
			sort === "title"
				? a.contents.book.name.localeCompare(b.contents.book.name)
				: b.at - a.at,
		);

	return (
		<section className={`${BOOKS_PAGE} gap-4`}>
			<div className="flex items-end justify-between gap-4">
				<div className="flex items-baseline gap-3">
					{tag && (
						<Link
							to="/books/library"
							search={(prev) => ({ ...prev, tag: undefined })}
							aria-label={`Clear ${tag}`}
							className="rounded-full px-2 py-0.5 text-footnote no-underline"
							style={{
								background: `oklch(0.94 0.045 ${tagHue(tag)})`,
								color: `oklch(0.42 0.13 ${tagHue(tag)})`,
							}}
						>
							{tag} ×
						</Link>
					)}
				</div>
				<div className="flex items-center gap-2">
					<Select
						className="w-auto! min-w-36"
						aria-label="Sort books"
						value={sort}
						onValueChange={(v) => setSort(v ?? "recent")}
						items={[
							{ value: "recent", label: "Recently read" },
							{ value: "title", label: "Title" },
						]}
					/>
					<NewBook />
				</div>
			</div>
			<Tabs
				variant="line"
				tone="accent"
				value={shelf}
				onValueChange={(value) =>
					void navigate({
						search: (prev) => ({
							...prev,
							shelf: value === "all" ? undefined : (value as Tab),
						}),
					})
				}
			>
				<TabsList>
					{TABS.map(([id, label]) => (
						<TabsTrigger key={id} value={id}>
							{label}
						</TabsTrigger>
					))}
				</TabsList>
			</Tabs>
			{shown.length === 0 ? (
				<Empty>
					<EmptyHeader>
						<EmptyTitle>
							{shelf === "all" ? "Your library is empty" : "Nothing here yet"}
						</EmptyTitle>
						<EmptyDescription>
							{shelf === "all"
								? "Start a book, or turn a folder of notes into one from its menu."
								: "Books appear here as you read, listen and save."}
						</EmptyDescription>
					</EmptyHeader>
				</Empty>
			) : (
				<div className="grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-x-3 gap-y-5">
					{shown.map((item) => (
						<BookCard key={item.contents.book.id} item={item} />
					))}
				</div>
			)}
		</section>
	);
}
