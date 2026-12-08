import { SearchField } from "@passui/react/search-field";
import { Text } from "@passui/react/text";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { useBooks } from "@/features/books/book";
import { artifactSchema } from "@/features/notebooks/notebook";
import { invokeCommand } from "@/lib/platform";

export const Route = createFileRoute("/books/search")({
	validateSearch: z.object({ q: z.string().optional() }),
	component: RouteComponent,
});

const hitsSchema = z.object({
	hits: z.array(z.object({ artifact: artifactSchema, snippet: z.string() })),
});

function RouteComponent() {
	const { q = "" } = Route.useSearch();
	const navigate = Route.useNavigate();
	const { data: books = [] } = useBooks();
	const [typed, setTyped] = useState(q);
	const [debounced, setDebounced] = useState(q);
	useEffect(() => {
		const timer = setTimeout(() => setDebounced(typed), 150);
		return () => clearTimeout(timer);
	}, [typed]);

	// Only chapters of books count here, so a note outside any book never shows up.
	const owner = useMemo(() => {
		const map = new Map<string, { bookId: string; title: string }>();
		for (const { book, chapters } of books)
			for (const c of chapters)
				map.set(c.note.id, { bookId: book.id, title: book.book?.title ?? "" });
		return map;
	}, [books]);

	const results = useQuery({
		queryKey: ["search", "books", debounced],
		enabled: !!debounced.trim(),
		queryFn: async () =>
			hitsSchema.parse(
				await invokeCommand("search_notes", {
					args: {
						query: debounced,
						filter: {
							folderId: null,
							tag: null,
							templatesOnly: false,
							modifiedSince: null,
							sortRecent: false,
						},
					},
				}),
			),
	});
	const hits = (results.data?.hits ?? []).filter((h) =>
		owner.has(h.artifact.id),
	);

	return (
		<section className="mx-auto grid max-w-2xl gap-4 p-4">
			<SearchField
				aria-label="Search books"
				placeholder="Search books"
				value={typed}
				autoFocus
				onChange={(event) => {
					setTyped(event.target.value);
					void navigate({
						search: { q: event.target.value || undefined },
						replace: true,
					});
				}}
			/>
			{debounced.trim() && !results.isPending && hits.length === 0 && (
				<Text className="text-muted-foreground">
					Nothing found in your books.
				</Text>
			)}
			<ul className="grid list-none gap-1 p-0">
				{hits.map(({ artifact, snippet }) => {
					const from = owner.get(artifact.id);
					if (!from) return null;
					return (
						<li key={artifact.id}>
							<Link
								to="/books/read/$id"
								params={{ id: from.bookId }}
								search={{ c: artifact.id, q: debounced.trim() }}
								className="grid gap-0.5 rounded-lg px-2 py-2 hover:bg-muted/60"
							>
								<Text weight="semibold">{artifact.name}</Text>
								<Text size="footnote" className="text-muted-foreground">
									{from.title}
								</Text>
								<Text size="footnote" className="line-clamp-2">
									{snippet}
								</Text>
							</Link>
						</li>
					);
				})}
			</ul>
		</section>
	);
}
