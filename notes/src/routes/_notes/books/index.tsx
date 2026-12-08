import { tagHue } from "@notables/kernel/utils/tag-hue";
import { PlayIcon } from "@passui/icons/play";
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
import {
	onShelf,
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

/** Books Home, as the design draws it: a featured book, where you stopped, then your shelf. */
function RouteComponent() {
	const { data: books = [] } = useBooks();
	const all = useReadingAll(books);
	const reading = onShelf("reading", all)
		.slice()
		.sort((a, b) => b.at - a.at);
	const featured = reading[0] ?? all[0];
	// The second card is the newest book you have not opened, else the next one.
	const next =
		all
			.filter((b) => b !== featured && b.at === 0)
			.sort(
				(a, b) => b.contents.book.updatedAt - a.contents.book.updatedAt,
			)[0] ?? all.find((b) => b !== featured);

	if (!featured)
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
		<section className="mx-auto grid w-full max-w-5xl gap-7 px-6 pt-3 pb-8">
			<div
				className={next ? "grid gap-3 lg:grid-cols-[1.9fr_1fr]" : "grid gap-5"}
			>
				<Featured item={featured} started={featured.at > 0} />
				{next && <NextUp item={next} />}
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
							<Link
								key={item.contents.book.id}
								to="/books/read/$id"
								params={{ id: item.contents.book.id }}
								className="grid grid-cols-[auto_1fr_auto] items-center gap-3 no-underline"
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
								<span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent text-on-accent">
									<PlayIcon className="size-3.5" />
								</span>
							</Link>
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

/** The book to pick up: its cover tilted on a wash of its own colour, with the way in. */
function Featured({ item, started }: { item: ShelfBook; started: boolean }) {
	const { book } = item.contents;
	const hue = tagHue(titleOf(item));
	const kind = book.book?.kind === "lightNovel" ? "Light novel" : "Novel";
	return (
		<div
			className="relative grid min-h-64 overflow-hidden rounded-2xl p-5 md:grid-cols-[1fr_11rem]"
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
					{started
						? `Continue · ${item.chapter ?? ""}`
						: `${kind} · Start reading`}
				</Text>
				<h1
					style={{ color: INK }}
					className="m-0 font-serif text-2xl leading-tight font-medium"
				>
					{titleOf(item)}
				</h1>
				<div
					style={{ color: INK }}
					className="m-0 line-clamp-2 max-w-md text-footnote opacity-75"
				>
					{[book.book?.penName, book.book?.synopsis]
						.filter(Boolean)
						.join(" · ")}
				</div>
				<div className="flex gap-2 pt-2">
					<Link
						to="/books/read/$id"
						params={{ id: book.id }}
						style={{ backgroundColor: INK }}
						className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-footnote font-semibold text-white no-underline shadow-sm"
					>
						<PlayIcon className="size-3.5" />
						{started ? "Continue reading" : "Read"}
					</Link>
					<Link
						to="/books/book/$id"
						params={{ id: book.id }}
						style={{ color: INK }}
						className="inline-flex h-8 shrink-0 items-center rounded-full bg-white/60 px-3.5 text-footnote font-semibold no-underline"
					>
						Contents
					</Link>
				</div>
			</div>
			<div className="hidden items-center justify-center md:flex">
				<BookCover
					title={titleOf(item)}
					author={book.book?.penName}
					feature
					className="w-36"
				/>
			</div>
		</div>
	);
}

/** The second feature: another of your books on a deep wash of its colour. */
function NextUp({ item }: { item: ShelfBook }) {
	const { book } = item.contents;
	const hue = tagHue(titleOf(item));
	return (
		<Link
			to="/books/read/$id"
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
					{item.at > 0 ? "Pick up" : "New on your shelf"}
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
