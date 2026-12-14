import { Button } from "@passui/react/button";
import { cn } from "@passui/react/cn";
import { Text } from "@passui/react/text";
import { CatalogueCover } from "@/components/books/catalogue-cover";
import { useCatalogue } from "@/features/books/catalogue";
import type { BookSource, CatalogItem } from "@/features/books/library";
import { messageOf } from "@/features/security/status";

export function CatalogueSource({
	source,
	query,
	enabled,
	onSelect,
}: {
	source: BookSource;
	query: string;
	enabled: boolean;
	onSelect: (item: CatalogItem) => void;
}) {
	const results = useCatalogue(source, query, enabled);
	const seen = new Set<string>();
	const items =
		results.data?.pages
			.flatMap((page) => page.items)
			.filter((item) => {
				if (seen.has(item.remoteId)) return false;
				seen.add(item.remoteId);
				return true;
			}) ?? [];
	return (
		<section className="grid gap-4">
			<div className="flex items-baseline justify-between gap-3">
				<h2 className="m-0 font-serif text-xl font-medium">{source.name}</h2>
				{results.isFetching && (
					<Text size="caption" tone="secondary" role="status">
						Searching…
					</Text>
				)}
			</div>
			{!source.endpoint ? (
				<Text size="footnote" tone="secondary">
					This catalogue is not connected yet.
				</Text>
			) : !enabled ? (
				<Text size="footnote" tone="secondary">
					Search for a title or author, or browse the catalogue.
				</Text>
			) : results.isError ? (
				<div className="grid justify-items-start gap-2">
					<Text role="alert" tone="danger">
						{messageOf(results.error)}
					</Text>
					<Button
						size="sm"
						variant="secondary"
						onClick={() => void results.refetch()}
					>
						Try again
					</Button>
				</div>
			) : !results.isPending && items.length === 0 ? (
				<Text size="footnote" tone="secondary">
					No books found. Try another title or author.
				</Text>
			) : (
				<>
					{results.data?.pages.some((page) => !page.remoteSearch) && query && (
						<Text size="caption" tone="secondary">
							This source matches titles on the current catalogue page.
						</Text>
					)}
					<div className="books-grid grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] max-md:grid-cols-3 gap-x-3 gap-y-5">
						{items.map((item) => (
							<button
								key={item.remoteId}
								type="button"
								onClick={() => onSelect(item)}
								className={cn(
									"group grid min-w-0 content-start gap-2 border-0 bg-transparent",
									"p-0 text-start",
								)}
							>
								<CatalogueCover source={source} item={item} />
								<div className="grid min-w-0 gap-0.5">
									<Text size="subheadline" weight="semibold" truncate>
										{item.title}
									</Text>
									{item.author && (
										<Text size="footnote" tone="secondary" truncate>
											{item.author}
										</Text>
									)}
								</div>
								<Text size="caption" tone="secondary">
									View availability
								</Text>
							</button>
						))}
					</div>
					{results.hasNextPage && (
						<Button
							size="sm"
							variant="secondary"
							className="w-fit"
							disabled={results.isFetchingNextPage}
							onClick={() => void results.fetchNextPage()}
						>
							{results.isFetchingNextPage ? "Loading…" : "More books"}
						</Button>
					)}
				</>
			)}
		</section>
	);
}
