import { Text } from "@passui/react/text";
import { Link } from "@tanstack/react-router";
import { useLibrary } from "@/features/books/library";
export function BooksSidebar() {
	const { data } = useLibrary();
	return (
		<nav aria-label="Books" className="flex h-full flex-col gap-5 px-3 py-4">
			<Link
				to="/"
				className="px-2 text-footnote text-label-secondary no-underline"
			>
				‹ Notables
			</Link>
			<Text size="title3" weight="semibold" className="px-2">
				Books
			</Text>
			<div className="flex flex-col gap-1">
				{[
					{ to: "/books", label: "Home" },
					{ to: "/books/library", label: "Library" },
					{ to: "/books/store", label: "Discover" },
					{ to: "/books/sources", label: "Sources" },
				].map((link) => (
					<Link
						key={link.to}
						to={link.to}
						activeOptions={{ exact: true }}
						activeProps={{ className: "bg-accent-soft text-accent-text" }}
						className="rounded-lg px-3 py-2 text-subheadline text-label no-underline hover:bg-fill"
					>
						{link.label}
					</Link>
				))}
			</div>
			<Text size="caption" tone="secondary" className="px-2">
				{data.entries.length} {data.entries.length === 1 ? "book" : "books"} in
				your library
			</Text>
			<Link
				to="/books/library"
				search={{ shelf: "saved" }}
				className="px-3 text-footnote text-label-secondary no-underline"
			>
				Saved
			</Link>
		</nav>
	);
}
