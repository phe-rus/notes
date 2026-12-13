import { useQuery } from "@tanstack/react-query";
import type { LibraryEntry } from "@/features/books/library";
import { invokeCommand } from "@/lib/platform";
import { BookCover } from "./book-cover";
export function PublicationCover({
	entry,
	className,
	compact = false,
	small = false,
	feature = false,
}: {
	entry: LibraryEntry;
	className?: string;
	compact?: boolean;
	small?: boolean;
	feature?: boolean;
}) {
	const { data } = useQuery({
		queryKey: ["publication-cover", entry.id, entry.cover],
		queryFn: () =>
			invokeCommand<string | null>("books_cover", { args: { id: entry.id } }),
		enabled: !!entry.cover && entry.origin !== "preview",
		staleTime: Infinity,
	});
	return (
		<BookCover
			title={entry.title}
			author={entry.author}
			image={data ?? undefined}
			imageId={entry.origin === "preview" ? entry.cover : undefined}
			className={className}
			compact={compact}
			small={small}
			feature={feature}
		/>
	);
}
