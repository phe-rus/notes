import { tagHue } from "@notables/kernel/utils/tag-hue";
import { cn } from "@passui/react/cn";
import { CatalogueCover } from "@/components/books/catalogue-cover";
import type { DiscoveryBook } from "@/features/books/discovery";

/** Catalogue highlights open availability; they are not yet owned publications. */
export function DiscoveryHighlights({
	books,
	onSelect,
}: {
	books: DiscoveryBook[];
	onSelect: (book: DiscoveryBook) => void;
}) {
	if (!books.length) return null;
	return (
		<div
			className={cn(
				"books-feature-strip books-edge-fade flex snap-x snap-proximity gap-3 overflow-x-auto",
				"pb-2",
				"lg:grid lg:grid-cols-[1.9fr_1fr] lg:overflow-visible lg:pb-0",
			)}
		>
			{books.slice(0, 2).map((book, index) => {
				const hue = tagHue(book.item.title);
				return (
					<button
						key={`${book.source.id}:${book.item.remoteId}`}
						type="button"
						onClick={() => onSelect(book)}
						className={cn(
							"grid min-h-64 min-w-0 content-between gap-4 overflow-hidden rounded-2xl",
							"p-5 text-start",
							index === 0
								? "text-[oklch(0.25_0.05_30)]"
								: "text-[oklch(0.95_0.02_30)]",
						)}
						style={{
							backgroundImage:
								index === 0
									? `linear-gradient(135deg, oklch(0.93 0.05 ${hue}), oklch(0.76 0.1 ${(hue + 25) % 360}))`
									: `linear-gradient(160deg, oklch(0.36 0.09 ${hue}), oklch(0.26 0.07 ${(hue + 25) % 360}))`,
						}}
					>
						<span className="text-caption font-semibold uppercase tracking-widest opacity-70">
							Discover
						</span>
						<CatalogueCover
							source={book.source}
							item={book.item}
							feature
							className="mx-auto w-20"
						/>
						<div className="grid min-w-0 gap-1">
							<span className="line-clamp-2 font-serif text-xl leading-tight">
								{book.item.title}
							</span>
							<span className="truncate text-footnote opacity-75">
								{book.item.author}
							</span>
						</div>
					</button>
				);
			})}
		</div>
	);
}
