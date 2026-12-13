import { tagHue } from "@notables/kernel/utils/tag-hue";
import { Text } from "@passui/react/text";
import { Link } from "@tanstack/react-router";
import { BookCover } from "@/components/books/book-cover";
import type { Recommendation, ShelfBook } from "@/features/books/reading-all";

const INK = "oklch(0.25 0.05 30)";

const titleOf = (item: ShelfBook) =>
	item.contents.book.book?.title || item.contents.book.name;

export function Featured({ pick: { item, reason } }: { pick: Recommendation }) {
	const { book } = item.contents;
	const hue = tagHue(titleOf(item));
	return (
		<Link
			to="/books/book/$id"
			params={{ id: book.id }}
			className="relative grid min-h-64 overflow-hidden rounded-2xl p-5 no-underline md:grid-cols-[1fr_11rem]"
			style={{
				color: INK,
				backgroundImage: `linear-gradient(135deg, oklch(0.93 0.05 ${hue}), oklch(0.76 0.1 ${(hue + 25) % 360}))`,
			}}
		>
			<div className="flex min-w-0 flex-col justify-center gap-4">
				<Text
					as="span"
					size="caption"
					weight="semibold"
					style={{ color: INK }}
					className="uppercase tracking-widest opacity-70"
				>
					{reason}
				</Text>
				<h1
					style={{ color: INK }}
					className="m-0 font-serif text-2xl leading-tight font-medium"
				>
					{titleOf(item)}
				</h1>
				<div
					style={{ color: INK }}
					className="line-clamp-2 max-w-md text-footnote opacity-75"
				>
					{[book.book?.penName, book.book?.synopsis]
						.filter(Boolean)
						.join(" · ")}
				</div>
				<span
					style={{ backgroundColor: INK }}
					className="inline-flex h-8 w-fit items-center rounded-full px-3.5 text-footnote font-semibold text-white shadow-sm"
				>
					View book
				</span>
			</div>
			<div className="hidden items-center justify-center md:flex">
				<BookCover
					title={titleOf(item)}
					author={book.book?.penName}
					feature
					className="w-36"
				/>
			</div>
		</Link>
	);
}
export function NextUp({ pick: { item, reason } }: { pick: Recommendation }) {
	const { book } = item.contents;
	const hue = tagHue(titleOf(item));
	return (
		<Link
			to="/books/book/$id"
			params={{ id: book.id }}
			className="flex min-h-64 flex-col items-start justify-between gap-6 overflow-hidden rounded-2xl p-5 text-[oklch(0.95_0.02_30)] no-underline"
			style={{
				backgroundImage: `linear-gradient(160deg, oklch(0.36 0.09 ${hue}), oklch(0.26 0.07 ${(hue + 25) % 360}))`,
			}}
		>
			<BookCover
				title={titleOf(item)}
				author={book.book?.penName}
				feature
				className="mx-auto w-28"
			/>
			<div className="grid gap-1">
				<Text
					as="span"
					size="caption"
					weight="semibold"
					className="uppercase tracking-widest opacity-70"
				>
					{reason}
				</Text>
				<span className="font-serif text-xl leading-tight">
					{titleOf(item)}
				</span>
				{book.book?.penName && (
					<span className="text-footnote opacity-70">{book.book.penName}</span>
				)}
			</div>
		</Link>
	);
}
