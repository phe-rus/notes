import { Button } from "@passui/react/button";
import { Dialog, DialogContent, DialogTitle } from "@passui/react/dialog";
import { Input } from "@passui/react/input";
import { Text } from "@passui/react/text";
import { useMutation, useQueries } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { openUrl } from "@tauri-apps/plugin-opener";
import { useState } from "react";
import {
	type CatalogItem,
	catalogQueryOptions,
	useLibrary,
	useLibraryMutation,
} from "@/features/books/library";
import { messageOf } from "@/features/security/status";
import { invokeCommand } from "@/lib/platform";
export const Route = createFileRoute("/_notes/books/store")({
	staticData: { title: "Discover" },
	component: RouteComponent,
});
function RouteComponent() {
	const { data } = useLibrary();
	const [search, setSearch] = useState("");
	const [query, setQuery] = useState("");
	const [pages, setPages] = useState<Record<string, string | undefined>>({});
	const [selected, setSelected] = useState<{
		sourceId: string;
		item: CatalogItem;
	} | null>(null);
	const sources = data.sources.filter((s) => s.enabled && s.endpoint);
	const results = useQueries({
		queries: sources.map((source) =>
			catalogQueryOptions(source, query, pages[source.id]),
		),
	});
	const details = useMutation({
		mutationFn: ({ sourceId, item }: { sourceId: string; item: CatalogItem }) =>
			invokeCommand<CatalogItem>("books_source_item", {
				args: { sourceId, item },
			}),
	});
	const acquire = useLibraryMutation("books_acquire");
	const item = details.data ?? selected?.item;
	return (
		<section className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 pt-4 pb-24 sm:px-6">
			<form
				className="flex gap-2"
				onSubmit={(e) => {
					e.preventDefault();
					setPages({});
					setQuery(search.trim());
				}}
			>
				<Input
					aria-label="Search book sources"
					placeholder="Search your sources"
					value={search}
					onChange={(e) => setSearch(e.target.value)}
					className="min-w-0 flex-1"
				/>
				<Button size="sm">Search</Button>
			</form>
			<Link
				to="/books/sources"
				className="self-start text-footnote text-accent"
			>
				Manage sources
			</Link>
			{!sources.length && (
				<div className="rounded-2xl bg-paper p-6">
					<Text size="title3" weight="semibold">
						Connect a source to discover books
					</Text>
					<Text tone="secondary" className="mt-2 whitespace-normal">
						The Notables catalogue will appear here when connected. You can add
						other compatible catalogues now, or import books from Library.
					</Text>
					<Link
						to="/books/sources"
						className="mt-4 inline-flex rounded-full bg-accent px-4 py-2 text-footnote text-on-accent no-underline"
					>
						Add a source
					</Link>
				</div>
			)}
			{sources.map((source, index) => {
				const result = results[index];
				return (
					<section key={source.id} className="flex flex-col gap-3">
						<Text size="title3" weight="semibold">
							{source.name}
						</Text>
						{result.isPending ? (
							<Text role="status" tone="secondary">
								Looking for books…
							</Text>
						) : result.isError ? (
							<Text role="alert" tone="danger">
								{messageOf(result.error)}
							</Text>
						) : (
							<>
								{query && !result.data?.remoteSearch && (
									<Text size="caption" tone="secondary">
										Filtering this catalogue page
									</Text>
								)}
								<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
									{result.data?.items.map((book) => (
										<button
											key={book.remoteId}
											type="button"
											className="flex min-w-0 flex-col gap-1 rounded-xl bg-paper p-4 text-start ring-1 ring-separator/50 hover:bg-fill"
											onClick={() => {
												details.reset();
												acquire.reset();
												setSelected({ sourceId: source.id, item: book });
												details.mutate({ sourceId: source.id, item: book });
											}}
										>
											<span className="line-clamp-2 text-subheadline font-semibold">
												{book.title}
											</span>
											<span className="line-clamp-2 text-footnote text-label-secondary">
												{book.author || "Unknown author"}
											</span>
											<span className="mt-2 text-caption text-label-tertiary">
												View availability and permissions
											</span>
										</button>
									))}
								</div>
								{!result.data?.items.length && (
									<Text tone="secondary">No books found on this page.</Text>
								)}
								{result.data?.next && (
									<Button
										size="sm"
										variant="secondary"
										className="self-start"
										onClick={() =>
											setPages({ ...pages, [source.id]: result.data?.next! })
										}
									>
										Next page
									</Button>
								)}
							</>
						)}
					</section>
				);
			})}
			<Dialog
				open={!!selected}
				onOpenChange={({ open }) => {
					if (!open) {
						setSelected(null);
						details.reset();
					}
				}}
			>
				<DialogContent className="mx-4 max-h-[80dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl p-5">
					<DialogTitle>{item?.title ?? "Book details"}</DialogTitle>
					{details.isPending && (
						<Text role="status">Checking the edition…</Text>
					)}
					{details.isError && (
						<Text role="alert" tone="danger">
							{messageOf(details.error)}
						</Text>
					)}
					{item && (
						<div className="flex flex-col gap-3">
							<Text tone="secondary">{item.author}</Text>
							<Text
								size="footnote"
								className="max-h-40 overflow-y-auto whitespace-normal"
							>
								{item.description.replace(/<[^>]*>/g, " ")}
							</Text>
							<div className="rounded-xl bg-fill/50 p-3">
								<Text size="footnote" weight="semibold">
									Source licence statement
								</Text>
								<Text
									size="footnote"
									tone="secondary"
									className="whitespace-normal"
								>
									{item.licence.statement || "No licence evidence supplied."}
								</Text>
								<Text
									size="caption"
									tone="secondary"
									className="mt-2 whitespace-normal"
								>
									Source metadata is not verified permission to redistribute.
									Import is for your reading library; sharing and export require
									a verified grant.
								</Text>
							</div>
							{item.downloadUrl && !details.isPending && !details.isError ? (
								<Button
									size="sm"
									disabled={acquire.isPending || acquire.isSuccess}
									onClick={() =>
										acquire.mutate({ sourceId: selected?.sourceId, item })
									}
								>
									{acquire.isPending
										? "Downloading and importing…"
										: acquire.isSuccess
											? "Added to Library"
											: "Add EPUB to Library"}
								</Button>
							) : (
								<Text size="footnote" tone="secondary">
									This edition has no supported open EPUB download. Protected
									loans stay with their authorised reading service.
								</Text>
							)}
							{item.canonicalUrl && (
								<Button
									size="sm"
									variant="secondary"
									onClick={() => void openUrl(item.canonicalUrl!)}
								>
									Open source record
								</Button>
							)}
							{acquire.isSuccess && (
								<Link to="/books/library" className="text-footnote text-accent">
									Open Library
								</Link>
							)}
							{acquire.isError && (
								<Text role="alert" tone="danger">
									{messageOf(acquire.error)}
								</Text>
							)}
						</div>
					)}
				</DialogContent>
			</Dialog>
		</section>
	);
}
