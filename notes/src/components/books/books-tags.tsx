import { TAG_PILL, tagHue } from "@notables/kernel/utils/tag-hue";
import { Badge } from "@passui/react/badge";
import { cn } from "@passui/react/cn";
import { SidebarGroup } from "@passui/react/sidebar";
import { Text } from "@passui/react/text";
import { Link } from "@tanstack/react-router";
import type { BookContents } from "@/features/books/book";

/** The #tags written in a book's chapters, once each, in the order they first appear. */
export function tagsOfBooks(books: BookContents[]): string[] {
	return [
		...new Set(books.flatMap((b) => b.chapters.flatMap((c) => c.note.tags))),
	];
}

/** The Tags group of the Books side: the same pills as the Notes side, narrowing the library. */
export function BooksTags({ books }: { books: BookContents[] }) {
	const tags = tagsOfBooks(books);

	return (
		<SidebarGroup>
			<Text
				as="h2"
				size="caption"
				tone="secondary"
				weight="medium"
				className="sticky top-0 z-10 bg-(--window) py-1 ps-2"
			>
				Tags
			</Text>
			<ul
				aria-label="Tags"
				className="m-0 flex list-none flex-wrap gap-1 p-0 ps-1"
			>
				<li>
					<Link
						to="/search"
						search={{ folder: "all" }}
						className="flex rounded-full outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
					>
						<Badge
							variant="secondary"
							className="h-auto bg-separator! px-1.5! py-[3px]! text-[0.625rem]! font-normal! leading-none"
						>
							All Tags
						</Badge>
					</Link>
				</li>
				{tags.map((tag) => (
					<li key={tag}>
						<Link
							to="/books/library"
							search={{ tag }}
							className="flex rounded-full outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
						>
							<Badge
								variant="secondary"
								className={cn(
									TAG_PILL,
									"h-auto px-1.5! py-[3px]! text-[0.625rem]! font-normal! leading-none shadow-none!",
								)}
								style={{ "--tag-hue": tagHue(tag) } as React.CSSProperties}
							>
								{tag}
							</Badge>
						</Link>
					</li>
				))}
			</ul>
		</SidebarGroup>
	);
}
