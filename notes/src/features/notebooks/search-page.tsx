import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { Input } from "@passui/react/input";
import { SearchField } from "@passui/react/search-field";
import { Select } from "@passui/react/select";
import { Text } from "@passui/react/text";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useSelector } from "@tanstack/react-store";
import { useEffect, useState } from "react";
import { useBooks } from "@/features/books/book";
import { messageOf } from "@/features/security/status";
import { preferences } from "@/features/settings/preferences";
import { invokeCommand } from "@/lib/platform";
import { DocumentCheck, looksLikeDocumentCode } from "./document-check";
import { type Artifact, artifactSchema, useArtifacts } from "./notebook";
import { hiddenTitle } from "./sensitive";

type Results = {
	total: number;
	hits: { artifact: Artifact; snippet: string }[];
};
export function SearchPage({
	query,
	onQuery,
}: {
	query: string;
	onQuery: (q: string) => void;
}) {
	const { artifacts } = useArtifacts();
	const prefs = useSelector(preferences);
	const hideTitles = prefs.hideSensitiveTitles;
	const [folder, setFolder] = useState(prefs.searchFolder);
	const [sort, setSort] = useState(prefs.searchRecent ? "recent" : "relevance");
	const [kind, setKind] = useState("all");
	const [tag, setTag] = useState("");
	const [date, setDate] = useState("");
	const [debounced, setDebounced] = useState(query);
	useEffect(() => {
		const timer = setTimeout(() => setDebounced(query), 150);
		return () => clearTimeout(timer);
	}, [query]);
	const filter = {
		folderId: folder === "all" ? null : folder,
		tag: tag.trim() ? `#${tag.trim().replace(/^#/, "")}` : null,
		templatesOnly: kind === "templates",
		modifiedSince: date ? new Date(`${date}T00:00:00`).getTime() : null,
		sortRecent: sort === "recent",
	};
	const results = useQuery({
		queryKey: ["search", debounced, filter],
		enabled: !!debounced.trim(),
		queryFn: async () => {
			const result = await invokeCommand<Results>("search_notes", {
				args: { query: debounced, filter },
			});
			return {
				...result,
				hits: result.hits.map((hit) => {
					const artifact = artifactSchema.parse(hit.artifact);

					return {
						...hit,
						artifact:
							artifact.sensitive && hideTitles
								? { ...artifact, name: hiddenTitle(artifact.updatedAt) }
								: artifact,
					};
				}),
			};
		},
	});
	// Books are found by their title, here beside the notes.
	const { data: books = [] } = useBooks();
	const needle = debounced.trim().toLowerCase();
	const bookHits = needle
		? books.filter(({ book }) =>
				`${book.name} ${book.book?.title ?? ""}`.toLowerCase().includes(needle),
			)
		: [];
	const byId = new Map(artifacts.map((a) => [a.id, a]));
	return (
		<div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-5 py-4">
			<SearchField
				aria-label="Search notes and books"
				placeholder="Search notes and books"
				value={query}
				autoFocus
				onChange={(e) => onQuery(e.target.value)}
			/>
			<div className="flex flex-wrap items-end gap-2">
				<Select
					className="w-auto! min-w-36"
					aria-label="Search folder"
					value={folder}
					onValueChange={(v) => setFolder(v ?? "all")}
					items={[
						{ value: "all", label: "All folders" },
						...artifacts
							.filter((a) => a.kind === "folder" && a.id !== "all")
							.map((a) => ({ value: a.id, label: a.name })),
					]}
				/>
				<Select
					className="w-auto! min-w-28"
					aria-label="Search kind"
					value={kind}
					onValueChange={(v) => setKind(v ?? "all")}
					items={[
						{ value: "all", label: "All notes" },
						{ value: "templates", label: "Templates" },
					]}
				/>
				<Select
					className="w-auto! min-w-36"
					aria-label="Search order"
					value={sort}
					onValueChange={(v) => setSort(v ?? "relevance")}
					items={[
						{ value: "relevance", label: "Best match" },
						{ value: "recent", label: "Recently edited" },
					]}
				/>
				<Input
					className="w-28!"
					aria-label="Filter by tag"
					placeholder="#tag"
					value={tag}
					onChange={(e) => setTag(e.target.value)}
				/>
				<label
					htmlFor="search-edited-since"
					className="flex flex-col gap-1 text-caption text-label-secondary"
				>
					Edited since
					<Input
						id="search-edited-since"
						type="date"
						value={date}
						onChange={(e) => setDate(e.target.value)}
						aria-label="Edited since"
					/>
				</label>
			</div>
			{results.isError && (
				<p role="alert" className="text-footnote text-danger">
					{messageOf(results.error)}
				</p>
			)}
			{results.isFetching && (
				<Text role="status" tone="secondary" size="footnote">
					Searching…
				</Text>
			)}
			<DocumentCheck query={query} />
			{!query.trim() ? (
				<Empty>
					<EmptyHeader>
						<EmptyTitle>Find something you wrote</EmptyTitle>
						<EmptyDescription>
							Search words from a title or note, then narrow by folder, tag or
							date.
						</EmptyDescription>
					</EmptyHeader>
				</Empty>
			) : results.data?.total === 0 &&
				bookHits.length === 0 &&
				looksLikeDocumentCode(query) ? null : results.data?.total === 0 &&
				bookHits.length === 0 ? (
				<Empty>
					<EmptyHeader>
						<EmptyTitle>No matches</EmptyTitle>
						<EmptyDescription>
							Try fewer words or broaden your filters.
						</EmptyDescription>
					</EmptyHeader>
				</Empty>
			) : (
				<section aria-label="Search results" className="grid gap-1">
					{bookHits.length > 0 && (
						<>
							<Text size="footnote" tone="secondary" weight="medium">
								Books
							</Text>
							{bookHits.map(({ book, chapters }) => (
								<Link
									key={book.id}
									to="/books/book/$id"
									params={{ id: book.id }}
									className="grid gap-1 rounded-lg px-3 py-3 no-underline hover:bg-fill/50"
								>
									<Text weight="semibold">{book.book?.title || book.name}</Text>
									<Text size="caption" tone="secondary">
										Book · {chapters.length} chapters
									</Text>
								</Link>
							))}
							{(results.data?.total ?? 0) > 0 && (
								<Text
									size="footnote"
									tone="secondary"
									weight="medium"
									className="mt-2"
								>
									Notes
								</Text>
							)}
						</>
					)}
					<Text size="footnote" tone="secondary" role="status">
						{results.data
							? `${results.data.total} matches${results.data.total > 100 ? " · showing the first 100" : ""}`
							: ""}
					</Text>
					{results.data?.hits.map(({ artifact: a, snippet }) => (
						<Link
							key={a.id}
							to="/note/$id"
							params={{ id: a.id }}
							className="grid gap-1 rounded-lg px-3 py-3 no-underline hover:bg-fill/50"
						>
							<Text weight="semibold">{a.name}</Text>
							<Text size="footnote" tone="secondary" className="line-clamp-2">
								{snippet}
							</Text>
							<Text size="caption" tone="secondary">
								{byId.get(a.parentId ?? "")?.name ?? "Notebook"} ·{" "}
								{new Date(a.updatedAt).toLocaleDateString()}
							</Text>
						</Link>
					))}
				</section>
			)}
		</div>
	);
}
