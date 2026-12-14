import { Button } from "@passui/react/button";
import { Input } from "@passui/react/input";
import { Select } from "@passui/react/select";
import { Text } from "@passui/react/text";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { CatalogueItem } from "@/components/books/catalogue-item";
import { CatalogueSource } from "@/components/books/catalogue-source";
import { BOOKS_PAGE } from "@/components/books/styles";
import { useRefreshCatalogue } from "@/features/books/catalogue";
import {
	type BookSource,
	type CatalogItem,
	useLibrary,
	useLibraryMutation,
} from "@/features/books/library";
import { messageOf } from "@/features/security/status";

export const Route = createFileRoute("/_notes/books/store")({
	staticData: { title: "Store" },
	validateSearch: (
		s: Record<string, unknown>,
	): {
		q: string;
		source: string;
		run: boolean;
		focus?: boolean;
	} => ({
		q: typeof s.q === "string" ? s.q.slice(0, 500) : "",
		source: typeof s.source === "string" ? s.source : "all",
		run: s.run === true,
		focus: s.focus === true ? true : undefined,
	}),
	component: RouteComponent,
});
function RouteComponent() {
	const { data: library } = useLibrary();
	const search = Route.useSearch();
	const navigate = Route.useNavigate();
	const searchInput = useRef<HTMLInputElement>(null);
	useEffect(() => {
		if (search.focus) searchInput.current?.focus();
	}, [search.focus]);
	const refresh = useRefreshCatalogue();
	const [query, setQuery] = useState(search.q);
	const [selected, setSelected] = useState<{
		source: BookSource;
		item: CatalogItem;
	} | null>(null);
	const connect = useLibraryMutation<BookSource>("books_source_save");
	useEffect(() => setQuery(search.q), [search.q]);
	const enabled = library.sources.filter((source) => source.enabled);
	const sources = enabled.filter(
		(source) => search.source === "all" || source.id === search.source,
	);
	const browseArchive = async () => {
		const archive =
			enabled.find((source) => source.kind === "archive") ??
			(await connect.mutateAsync({
				source: {
					id: "",
					name: "Internet Archive",
					kind: "archive",
					endpoint: "https://archive.org",
					enabled: true,
					builtin: false,
				},
			}));
		void navigate({ search: { q: "", source: archive.id, run: true } });
	};
	return (
		<section className={`${BOOKS_PAGE} gap-7`}>
			<div className="flex flex-wrap items-center justify-between gap-3">
				<Button
					size="sm"
					variant="secondary"
					disabled={connect.isPending}
					onClick={() => void browseArchive().catch(() => {})}
				>
					{connect.isPending ? "Connecting…" : "Browse Internet Archive"}
				</Button>
				<Link
					to="/books/sources"
					className="text-footnote font-semibold text-accent-text no-underline"
				>
					Sources
				</Link>
			</div>
			<form
				className="flex flex-wrap items-center gap-2"
				onSubmit={(event) => {
					event.preventDefault();
					if (search.run && query.trim() === search.q) void refresh();
					void navigate({
						search: { ...search, q: query.trim(), run: true },
					});
				}}
			>
				<Input
					ref={searchInput}
					aria-label="Search books"
					placeholder="Title or author"
					maxLength={500}
					value={query}
					onChange={(event) => setQuery(event.target.value)}
					className="min-w-40 flex-1"
				/>
				<Select
					aria-label="Book source"
					value={search.source}
					onValueChange={(source) =>
						void navigate({ search: { ...search, source: source ?? "all" } })
					}
					items={[
						{ value: "all", label: "All sources" },
						...enabled.map((source) => ({
							value: source.id,
							label: source.name,
						})),
					]}
					className="w-auto! min-w-36"
				/>
				<Button type="submit" size="sm">
					Search
				</Button>
			</form>
			{!library.sources.find((source) => source.id === "notables")
				?.endpoint && (
				<Text size="caption" tone="secondary">
					Notables catalogue is not connected. Added sources remain independent.
				</Text>
			)}
			{connect.isError && (
				<Text role="alert" tone="danger">
					{messageOf(connect.error)}
				</Text>
			)}
			{sources.map((source) => (
				<CatalogueSource
					key={source.id}
					source={source}
					query={search.q}
					enabled={search.run}
					onSelect={(item) => setSelected({ source, item })}
				/>
			))}
			{sources.length === 0 && (
				<Text tone="secondary">
					This source is disabled or no longer available. Choose another source.
				</Text>
			)}
			{selected && (
				<CatalogueItem
					key={`${selected.source.id}:${selected.item.remoteId}`}
					{...selected}
					onClose={() => setSelected(null)}
				/>
			)}
		</section>
	);
}
