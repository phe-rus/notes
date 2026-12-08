import { tagHue } from "@notables/kernel/utils/tag-hue";
import { PlayIcon } from "@passui/icons/play";
import { StoreIcon } from "@passui/icons/store";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { Text } from "@passui/react/text";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useBooks } from "@/features/books/book";
import { BookCard } from "@/features/books/book-card";
import { BookCover } from "@/features/books/book-cover";
import { BOOKS_PAGE } from "@/features/books/books-page";
import {
	onShelf,
	type Recommendation,
	recommend,
	type ShelfBook,
	useReadingAll,
} from "@/features/books/reading-all";

export const Route = createFileRoute("/_notes/books/")({
	staticData: { title: "Home" },
	component: RouteComponent,
});

/** The ink on the pastel feature card, the same in light and dark. */
const INK = "oklch(0.25 0.05 30)";

const titleOf = (item: ShelfBook) =>
	item.contents.book.book?.title || item.contents.book.name;

/**
 * Books Home, as the design draws it. The cards on top are recommendations,
 * chosen for you; where you stopped is under Continue; then your shelf. A book
 * opens on its own page, never straight into the reader.
 */
function RouteComponent() {
	const { data: books = [] } = useBooks();
	const all = useReadingAll(books);
	const reading = onShelf("reading", all)
		.slice()
		.sort((a, b) => b.at - a.at);
	const picks = recommend(all);

	if (all.length === 0)
		return (
			<section className="grid p-4">
				<Empty>
					<EmptyHeader>
						<EmptyTitle>Nothing to read yet</EmptyTitle>
						<EmptyDescription>
							Books you write or add appear here. Start one from Library.
						</EmptyDescription>
					</EmptyHeader>
				</Empty>
			</section>
		);

	return (
		<section className={`${BOOKS_PAGE} gap-7`}>
			<div
				className={
					picks.length > 0
						? "grid gap-3 lg:grid-cols-[1.9fr_1fr]"
						: "grid gap-3"
				}
			>
				{picks[0] ? <Featured pick={picks[0]} /> : <StoreCard />}
				{picks[0] && (picks[1] ? <NextUp pick={picks[1]} /> : <StoreCard />)}
			</div>

			{reading.length > 0 && (
				<div className="grid gap-4">
					<div className="flex items-baseline gap-3">
						<h2 className="m-0 font-serif text-xl font-medium">Continue</h2>
						<Text size="footnote" tone="secondary">
							Pick up where you left off
						</Text>
					</div>
					<div className="grid grid-cols-[repeat(auto-fill,minmax(17rem,1fr))] gap-x-8 gap-y-5">
						{reading.map((item) => (
							<div
								key={item.contents.book.id}
								className="grid grid-cols-[1fr_auto] items-center gap-3"
							>
								<Link
									to="/books/book/$id"
									params={{ id: item.contents.book.id }}
									className="grid min-w-0 grid-cols-[auto_1fr] items-center gap-3 no-underline"
								>
									<BookCover title={titleOf(item)} small className="w-11" />
									<div className="grid min-w-0 gap-1">
										<Text
											as="span"
											className="truncate font-serif text-base leading-tight"
										>
											{titleOf(item)}
										</Text>
										<Text size="caption" tone="secondary" truncate>
											{item.chapter} · {item.percent}%
										</Text>
										<div className="h-[3px] overflow-hidden rounded-full bg-separator">
											<div
												className="h-full rounded-full bg-accent"
												style={{ width: `${Math.max(item.percent, 2)}%` }}
											/>
										</div>
									</div>
								</Link>
								<Link
									to="/books/read/$id"
									params={{ id: item.contents.book.id }}
									aria-label={`Continue ${titleOf(item)}`}
									className="grid size-8 shrink-0 place-items-center rounded-full bg-accent text-on-accent"
								>
									<PlayIcon className="size-3.5" />
								</Link>
							</div>
						))}
					</div>
				</div>
			)}

			<div className="grid gap-4">
				<div className="flex items-baseline justify-between gap-3">
					<h2 className="m-0 font-serif text-xl font-medium">Your books</h2>
					<Link
						to="/books/library"
						className="text-footnote text-accent-text no-underline"
					>
						See all
					</Link>
				</div>
				<div className="grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-x-3 gap-y-5">
					{all.map((item) => (
						<BookCard key={item.contents.book.id} item={item} />
					))}
				</div>
			</div>
		</section>
	);
}

/** The lead recommendation: its cover on a wash of its own colour. The whole card opens the book page. */
function Featured({ pick: { item, reason } }: { pick: Recommendation }) {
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

/** The second recommendation, on a deep wash of its colour. */
function NextUp({ pick: { item, reason } }: { pick: Recommendation }) {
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

/** Discovery, until there are store picks to show: a way into the Store. */
function StoreCard() {
	return (
		<Link
			to="/books/store"
			className="flex min-h-64 flex-col items-start justify-between gap-6 overflow-hidden rounded-2xl p-5 text-[oklch(0.95_0.02_30)] no-underline"
			style={{
				backgroundImage:
					"linear-gradient(160deg, oklch(0.36 0.09 270), oklch(0.26 0.07 295))",
			}}
		>
			<span className="mx-auto mt-6 grid size-20 place-items-center rounded-2xl bg-white/10">
				<StoreIcon className="size-9" />
			</span>
			<div className="grid gap-1">
				<Text
					as="span"
					size="caption"
					weight="semibold"
					className="uppercase tracking-widest opacity-70"
				>
					New in the Store
				</Text>
				<span className="font-serif text-xl leading-tight">
					Find your next book
				</span>
				<span className="text-footnote opacity-70">New and trending</span>
			</div>
		</Link>
	);
}
