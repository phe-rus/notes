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
import { LibraryActions } from "@/components/books/library-actions";
import { PublicationCard } from "@/components/books/publication-card";
import { BOOKS_PAGE } from "@/components/books/styles";
import { useLibrary } from "@/features/books/library";
import { usePublicationShelves } from "@/features/books/publication-shelves";
import type { Tab } from "@/features/books/reading-all";
import { IDS, onShelf, type Shelf, TABS } from "@/features/books/reading-all";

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
	const { data: library } = useLibrary();
	const all = usePublicationShelves(library.entries);
	const shown = (shelf === "all" ? all : onShelf(shelf as Shelf, all))
		.filter((b) => !tag || b.entry.collections.includes(tag))
		.slice()
		.sort((a, b) =>
			sort === "title"
				? a.entry.title.localeCompare(b.entry.title)
				: b.at - a.at || b.entry.addedAt - a.entry.addedAt,
		);

	return (
		<section className={`${BOOKS_PAGE} gap-4`}>
			<div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
				{tag && (
					<div className="flex min-w-0 items-baseline gap-3">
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
				)}
				<div className="grid w-full min-w-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-2 md:ms-auto md:w-auto">
					<Select
						className="min-w-0! w-full! max-md:min-h-10! md:w-auto! md:min-w-36!"
						aria-label="Sort books"
						value={sort}
						onValueChange={(v) => setSort(v ?? "recent")}
						items={[
							{ value: "recent", label: "Recently read" },
							{ value: "title", label: "Title" },
						]}
					/>
					<LibraryActions />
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
				<TabsList className="w-full!">
					{TABS.map(([id, label]) => (
						<TabsTrigger
							key={id}
							value={id}
							className="min-w-0 flex-1 px-2! max-md:min-h-10!"
						>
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
								? "Import a book to keep it in your private library."
								: "Books appear here as you read and save."}
						</EmptyDescription>
					</EmptyHeader>
				</Empty>
			) : (
				<div className="books-grid grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] max-md:grid-cols-3 gap-x-3 gap-y-5">
					{shown.map((item) => (
						<PublicationCard key={item.entry.id} item={item} />
					))}
				</div>
			)}
		</section>
	);
}
