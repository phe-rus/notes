import { Input } from "@passui/react/input";
import { Select } from "@passui/react/select";
import { Text } from "@passui/react/text";
import { useSuspenseQueries } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { LibraryActions } from "@/components/books/library-actions";
import { PublicationCard } from "@/components/books/publication-card";
import { useLibrary } from "@/features/books/library";
import { readingStateQueryOptions } from "@/features/books/reading-state";
export const Route = createFileRoute("/_notes/books/library")({
	staticData: { title: "Library" },
	validateSearch: (s: Record<string, unknown>) => ({
		shelf: typeof s.shelf === "string" ? s.shelf : undefined,
	}),
	component: RouteComponent,
});
function RouteComponent() {
	const { data } = useLibrary();
	const { shelf } = Route.useSearch();
	const [query, setQuery] = useState("");
	const [collection, setCollection] = useState("all");
	const [sort, setSort] = useState("recent");
	const states = useSuspenseQueries({
		queries: data.entries.map((e) => readingStateQueryOptions(e.id)),
	});
	const shown = data.entries
		.map((entry, i) => ({ entry, state: states[i].data }))
		.filter(
			({ entry, state }) =>
				(!query ||
					`${entry.title} ${entry.author}`
						.toLowerCase()
						.includes(query.toLowerCase())) &&
				(shelf !== "saved" || state.liked) &&
				(collection === "all" || entry.collections.includes(collection)),
		)
		.sort((a, b) =>
			sort === "title"
				? a.entry.title.localeCompare(b.entry.title)
				: b.entry.addedAt - a.entry.addedAt,
		);
	const collections = [...new Set(data.entries.flatMap((e) => e.collections))];
	return (
		<section className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 pt-4 pb-24 sm:px-6">
			<LibraryActions />
			<Input
				aria-label="Search library"
				placeholder="Search your library"
				value={query}
				onChange={(e) => setQuery(e.target.value)}
			/>
			<div className="flex flex-wrap gap-2">
				<Select
					aria-label="Sort books"
					value={sort}
					onValueChange={(v) => setSort(v ?? "recent")}
					items={[
						{ value: "recent", label: "Recently added" },
						{ value: "title", label: "Title" },
					]}
				/>
				{collections.length > 0 && (
					<Select
						aria-label="Collection"
						value={collection}
						onValueChange={(v) => setCollection(v ?? "all")}
						items={[
							{ value: "all", label: "All collections" },
							...collections.map((v) => ({ value: v, label: v })),
						]}
					/>
				)}
			</div>
			{shown.length ? (
				<div className="books-library-grid">
					{shown.map(({ entry, state }) => (
						<PublicationCard
							key={entry.id}
							entry={entry}
							progress={Math.round((state.position?.ratio ?? 0) * 100)}
						/>
					))}
				</div>
			) : (
				<Text tone="secondary" className="py-10 text-center">
					{query
						? "No books match your search."
						: "No books here yet. Import a book or browse your sources."}
				</Text>
			)}
		</section>
	);
}
