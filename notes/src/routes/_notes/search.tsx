import { tagHue } from "@notables/kernel/utils/tag-hue";
import { Button } from "@passui/react/button";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { Input } from "@passui/react/input";
import { Select } from "@passui/react/select";
import { Text } from "@passui/react/text";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSelector } from "@tanstack/react-store";
import { FlatChoice } from "@/components/flat-choice";
import { HighlightedText } from "@/components/highlighted-text";
import { SearchQueryField } from "@/components/search-query-field";
import { useBooks } from "@/features/books/book";
import {
	DocumentCheck,
	looksLikeDocumentCode,
} from "@/features/notebooks/document-check";
import {
	artifactsQueryOptions,
	notesByTag,
	useListedArtifacts,
} from "@/features/notebooks/notebook";
import { NotebookNoteCard } from "@/features/notebooks/notebook-note-card";
import {
	type SearchCriteria,
	searchQueryOptions,
	searchSchema,
	taggedSearchResults,
} from "@/features/search/search";
import { messageOf } from "@/features/security/status";
import { preferences } from "@/features/settings/preferences";
import { usePhone } from "@/lib/use-phone";

export const Route = createFileRoute("/_notes/search")({
	validateSearch: searchSchema,
	loader: ({ context }) => context.queryClient.query(artifactsQueryOptions),
	staticData: { title: "Search" },
	component: RouteComponent,
});

function RouteComponent() {
	const search = Route.useSearch();
	const navigate = Route.useNavigate();
	const artifacts = useListedArtifacts();
	const prefs = useSelector(preferences);
	const { data: books = [] } = useBooks();
	const phone = usePhone();
	const gallery = !phone || prefs.collectionView === "gallery";
	const query = search.q ?? "";
	const tag = search.tag ?? "";
	const folder = search.folder ?? prefs.searchFolder;
	const sort = search.sort ?? (prefs.searchRecent ? "recent" : "relevance");
	const kind = search.kind ?? "all";
	const date = search.date ?? "";
	const scope = search.scope ?? "all";
	const criteria = { ...search, folder, sort };
	const results = useQuery(
		searchQueryOptions({ criteria, hideTitles: prefs.hideSensitiveTitles }),
	);
	const needle = query.trim().toLowerCase();
	const bookHits =
		needle && !tag && kind !== "templates"
			? books.filter(
					({ book }) =>
						(!folder || folder === "all" || book.id === folder) &&
						(!date ||
							book.updatedAt >= new Date(`${date}T00:00:00`).getTime()) &&
						`${book.name} ${book.book?.title ?? ""}`
							.toLowerCase()
							.includes(needle),
				)
			: [];
	const byId = new Map(artifacts.map((a) => [a.id, a]));
	const tags = notesByTag(artifacts.filter((a) => !a.sensitive));
	const tagged = taggedSearchResults(artifacts, criteria);
	const hits = results.data?.hits ?? [];
	const mobileBooks = bookHits.map(({ book, chapters }) => ({
		id: book.id,
		title: book.book?.title || book.name,
		chapters: chapters.length,
	}));
	const showNotes = scope !== "books";
	const showBooks = scope !== "notes";
	const [top, ...rest] = hits;
	const CARD =
		"overflow-hidden rounded-[20px] border border-separator/60 bg-paper";
	const label = "px-1 font-semibold text-footnote text-label-secondary";
	const folderName = (id: string | null | undefined) =>
		byId.get(id ?? "")?.name ?? "Notebook";
	const onFilter = (changes: Partial<SearchCriteria>) =>
		void navigate({
			search: (previous) => ({ ...previous, ...changes }),
			replace: true,
		});
	const onQuery = (q: string) => onFilter({ q: q || undefined });
	return (
		<div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-5 py-4 max-md:px-4 max-md:pb-8">
			<SearchQueryField
				className="max-md:hidden"
				value={query}
				onChange={onQuery}
			/>
			<div className="flex flex-wrap items-end gap-2 max-md:hidden">
				<Select
					className="w-auto! min-w-36"
					aria-label="Search folder"
					value={folder}
					onValueChange={(v) => onFilter({ folder: v ?? "all" })}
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
					onValueChange={(v) =>
						onFilter({ kind: v === "templates" ? "templates" : "all" })
					}
					items={[
						{ value: "all", label: "All notes" },
						{ value: "templates", label: "Templates" },
					]}
				/>
				<Select
					className="w-auto! min-w-36"
					aria-label="Search order"
					value={sort}
					onValueChange={(v) =>
						onFilter({ sort: v === "recent" ? "recent" : "relevance" })
					}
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
					onChange={(e) => onFilter({ tag: e.target.value || undefined })}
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
						onChange={(e) => onFilter({ date: e.target.value || undefined })}
						aria-label="Edited since"
					/>
				</label>
			</div>
			{results.isError && (
				<Text as="p" role="alert" size="footnote" tone="danger">
					{messageOf(results.error)}
				</Text>
			)}
			{results.isFetching && (
				<Text role="status" tone="secondary" size="footnote">
					Searching…
				</Text>
			)}
			<DocumentCheck query={query} />
			{!query.trim() ? (
				<section aria-label="Tags" className="grid gap-4">
					<div className="flex flex-wrap gap-2">
						{tags.map(([name, notes]) => (
							<Button
								key={name}
								variant={
									tag.toLowerCase() === name.slice(1).toLowerCase()
										? "accent"
										: "secondary"
								}
								size="sm"
								aria-pressed={tag.toLowerCase() === name.slice(1).toLowerCase()}
								onClick={() =>
									onFilter({
										tag:
											tag.toLowerCase() === name.slice(1).toLowerCase()
												? undefined
												: name.slice(1),
									})
								}
							>
								<span
									style={{
										color:
											tag.toLowerCase() === name.slice(1).toLowerCase()
												? undefined
												: `oklch(0.62 0.15 ${tagHue(name)})`,
									}}
								>
									#
								</span>
								{name.slice(1)}{" "}
								<span className="text-caption tabular-nums">
									{notes.length}
								</span>
							</Button>
						))}
					</div>
					{tagged.length === 0 ? (
						<Empty>
							<EmptyHeader>
								<EmptyTitle>
									{tag ? `No notes tagged #${tag}` : "Find something you wrote"}
								</EmptyTitle>
								<EmptyDescription>
									{tag
										? "Choose another tag or broaden your filters."
										: "Search words from a title or note, or choose a tag to browse."}
								</EmptyDescription>
							</EmptyHeader>
						</Empty>
					) : (
						<>
							<Text as="h2" size="title3" weight="bold">
								{tag ? `#${tag}` : "Tagged notes"}
							</Text>
							{!gallery && (
								<div className="overflow-hidden rounded-2xl border border-separator/60 bg-paper">
									{tagged.map((note) => (
										<Link
											key={note.id}
											to="/$id"
											params={{ id: note.id }}
											className="grid gap-0.5 border-b border-separator/60 px-4 py-3 no-underline last:border-b-0"
										>
											<Text weight="bold">{note.name}</Text>
											<Text size="footnote" tone="tertiary">
												Edited {new Date(note.updatedAt).toLocaleDateString()}
											</Text>
										</Link>
									))}
								</div>
							)}
							{gallery && (
								<div className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-x-5 gap-y-6">
									{tagged.map((note) => (
										<NotebookNoteCard
											key={note.id}
											artifact={note}
											showTags
											where={
												note.parentId
													? byId.get(note.parentId)?.name
													: undefined
											}
										/>
									))}
								</div>
							)}
						</>
					)}
				</section>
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
			) : gallery ? (
				<section
					aria-label="Search results"
					className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-5"
				>
					{showBooks &&
						bookHits.map(({ book, chapters }) => (
							<Link
								key={book.id}
								to="/books/book/$id"
								params={{ id: book.id }}
								className="flex min-h-40 flex-col justify-end gap-2 rounded-xl border border-separator/60 bg-paper p-4 no-underline"
							>
								<Text weight="semibold">{book.book?.title || book.name}</Text>
								<Text size="caption" tone="secondary">
									Book · {chapters.length} chapters
								</Text>
							</Link>
						))}
					{showNotes &&
						hits.map(({ artifact }) => (
							<NotebookNoteCard
								key={artifact.id}
								artifact={artifact}
								showTags
								where={byId.get(artifact.parentId ?? "")?.name}
							/>
						))}
				</section>
			) : (
				<div className="grid gap-4 md:hidden">
					<FlatChoice
						label="Show"
						value={scope}
						onChange={(scope) => onFilter({ scope })}
						options={[
							{
								value: "all",
								label: `All ${hits.length + mobileBooks.length}`,
							},
							{ value: "notes", label: `Notes ${hits.length}` },
							{ value: "books", label: `Books ${mobileBooks.length}` },
						]}
					/>
					{showNotes && top && (
						<section className="grid gap-2">
							<Text as="p" className={label}>
								Top hit
							</Text>
							<Link
								to="/$id"
								params={{ id: top.artifact.id }}
								className={`${CARD} grid gap-1 px-4 py-3 no-underline`}
							>
								<Text size="headline" weight="bold" className="text-label!">
									<HighlightedText text={top.artifact.name} needle={needle} />
								</Text>
								<Text
									size="subheadline"
									tone="secondary"
									className="line-clamp-2"
								>
									<HighlightedText text={top.snippet} needle={needle} />
								</Text>
								<Text size="footnote" tone="tertiary">
									{folderName(top.artifact.parentId)} ·{" "}
									{new Date(top.artifact.updatedAt).toLocaleDateString()}
								</Text>
							</Link>
						</section>
					)}
					{showNotes && rest.length > 0 && (
						<section className="grid gap-2">
							<Text as="p" className={label}>
								Notes {rest.length}
							</Text>
							<div className={CARD}>
								{rest.map(({ artifact: a, snippet }) => (
									<Link
										key={a.id}
										to="/$id"
										params={{ id: a.id }}
										className="grid gap-0.5 border-separator/60 border-b px-4 py-3 no-underline last:border-b-0"
									>
										<Text weight="bold" className="text-label!">
											<HighlightedText text={a.name} needle={needle} />
										</Text>
										<Text
											size="subheadline"
											tone="secondary"
											className="line-clamp-1"
										>
											<HighlightedText text={snippet} needle={needle} />
										</Text>
										<Text size="footnote" tone="tertiary">
											{folderName(a.parentId)} ·{" "}
											{new Date(a.updatedAt).toLocaleDateString()}
										</Text>
									</Link>
								))}
							</div>
						</section>
					)}
					{showBooks && mobileBooks.length > 0 && (
						<section className="grid gap-2">
							<Text as="p" className={label}>
								Books {mobileBooks.length}
							</Text>
							<div className={CARD}>
								{mobileBooks.map((book) => (
									<Link
										key={book.id}
										to="/books/book/$id"
										params={{ id: book.id }}
										className="grid gap-0.5 border-separator/60 border-b px-4 py-3 no-underline last:border-b-0"
									>
										<Text weight="bold" className="text-label!">
											<HighlightedText text={book.title} needle={needle} />
										</Text>
										<Text size="footnote" tone="tertiary">
											Book · {book.chapters} chapters
										</Text>
									</Link>
								))}
							</div>
						</section>
					)}
				</div>
			)}
		</div>
	);
}
