import { Link } from "@tanstack/react-router";
import type { LibraryEntry } from "@/features/books/library";
import { BookCover } from "./book-cover";
export function PublicationCard({
	entry,
	progress = 0,
}: {
	entry: LibraryEntry;
	progress?: number;
}) {
	return (
		<Link
			to="/books/book/$id"
			params={{ id: entry.id }}
			className="flex min-w-0 flex-col gap-2 no-underline text-label"
		>
			<BookCover
				title={entry.title}
				author={entry.author}
				image={entry.cover ?? undefined}
				compact
				className="w-full"
			/>
			<span className="line-clamp-2 text-footnote font-medium">
				{entry.title}
			</span>
			<span className="truncate text-caption text-label-secondary">
				{entry.author || "Unknown author"}
			</span>
			<span className="text-caption2 text-label-tertiary">
				{progress
					? `${progress}% read`
					: entry.origin === "preview"
						? "Your preview"
						: entry.origin === "import"
							? "Imported"
							: "Downloaded"}
			</span>
		</Link>
	);
}
