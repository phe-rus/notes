import { BookIcon } from "@passui/icons/book";
import { CheckmarkCircleIcon } from "@passui/icons/checkmark-circle";
import { HeadphonesIcon } from "@passui/icons/headphones";
import { Button } from "@passui/react/button";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { Text } from "@passui/react/text";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { BOOK_KINDS, useBook, useSetChapter } from "@/features/books/book";
import { BookActions } from "@/features/books/book-actions";
import { BookCover } from "@/features/books/book-cover";
import { useReadingAll } from "@/features/books/reading-all";

export const Route = createFileRoute("/_notes/books/book/$id")({
	staticData: { title: "Library" },
	component: RouteComponent,
});

/** The first chapters of a book are open to everyone; the author can open more. */
const FREE_CHAPTERS = 3;
const SHOWN = 5;

const day = new Intl.DateTimeFormat(undefined, {
	month: "short",
	day: "numeric",
});

/**
 * A book's own page, as the design draws it: the cover, the title and author,
 * Read and Listen, the story, then the chapters and the facts. Like and Share
 * live in the header, with the way back to the Library.
 */
function RouteComponent() {
	const { id } = Route.useParams();
	const { data } = useBook(id);
	const setChapter = useSetChapter();
	const [more, setMore] = useState(false);
	const [all, setAll] = useState(false);
	const [item] = useReadingAll(data ? [data] : []);

	if (!data || !item)
		return (
			<article className="p-4">
				<Empty>
					<EmptyHeader>
						<EmptyTitle>This book is not available</EmptyTitle>
						<EmptyDescription>
							The reader opens books from your library.
						</EmptyDescription>
					</EmptyHeader>
				</Empty>
			</article>
		);

	const { book, chapters, words } = data;
	const config = book.book;
	const title = config?.title || book.name;
	const kind = BOOK_KINDS.find((k) => k.value === config?.kind)?.label;
	const started = item.at > 0 && !item.finished;
	const shown = all ? chapters : chapters.slice(0, SHOWN);
	let lastVolume: string | null = null;

	return (
		<article className="mx-auto grid w-full max-w-4xl gap-10 px-6 pt-3 pb-10">
			<div className="grid items-start gap-6 md:grid-cols-[11rem_1fr]">
				<BookCover
					title={title}
					author={config?.penName}
					feature
					className="w-44"
				/>
				<div className="grid min-w-0 gap-2.5">
					<h1 className="m-0 font-serif text-3xl leading-tight font-medium">
						{title}
					</h1>
					{config?.penName && (
						<Text className="text-accent-text" weight="medium">
							{config.penName}
						</Text>
					)}
					<Text size="footnote" tone="secondary">
						{[
							kind,
							`${chapters.length} ${chapters.length === 1 ? "chapter" : "chapters"}`,
							`${words.toLocaleString()} words`,
						]
							.filter(Boolean)
							.join(" · ")}
					</Text>
					<div className="flex flex-wrap items-center gap-2 pt-1">
						<Link
							to="/books/read/$id"
							params={{ id }}
							className="inline-flex h-9 items-center gap-2 rounded-full bg-accent px-4 text-subheadline font-semibold text-on-accent no-underline shadow-sm"
						>
							<BookIcon className="size-4" />
							{started
								? `Continue · ${item.chapter}`
								: item.finished
									? "Read again"
									: "Read"}
						</Link>
						<Button
							variant="secondary"
							disabled
							title="Narration is coming"
							className="h-9 rounded-full px-4"
						>
							<HeadphonesIcon className="size-4" />
							Listen
						</Button>
						<BookActions id={id} title={title} large />
					</div>
					{config?.synopsis && (
						<div className="max-w-xl pt-1 font-serif text-body leading-relaxed">
							<p className={more ? "m-0" : "m-0 line-clamp-3"}>
								{config.synopsis}
							</p>
							{config.synopsis.length > 180 && !more && (
								<button
									type="button"
									onClick={() => setMore(true)}
									className="border-0 bg-transparent p-0 text-footnote font-semibold text-accent-text"
								>
									more
								</button>
							)}
						</div>
					)}
					<div className="flex flex-wrap gap-2 pt-1">
						{config?.originality?.basis === "own" && (
							<span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2.5 py-1 text-caption font-semibold text-success">
								<CheckmarkCircleIcon className="size-3" />
								Original
							</span>
						)}
					</div>
				</div>
			</div>

			<section className="grid gap-3">
				<h2 className="m-0 font-serif text-xl font-medium">
					Ratings &amp; reviews
				</h2>
				<div className="grid gap-4 rounded-2xl bg-fill/50 p-5 sm:grid-cols-[auto_1fr] sm:items-center">
					<div className="grid gap-0.5 text-center">
						<span className="font-serif text-5xl leading-none text-label-tertiary">
							—
						</span>
						<Text
							size="caption"
							tone="secondary"
							className="uppercase tracking-widest"
						>
							Out of 5
						</Text>
					</div>
					<div className="grid gap-1.5">
						{[5, 4, 3, 2, 1].map((n) => (
							<div key={n} className="flex items-center gap-2">
								<Text size="caption" tone="secondary" className="w-3 text-end">
									{n}
								</Text>
								<span className="h-1 flex-1 rounded-full bg-separator" />
							</div>
						))}
						<Text size="footnote" tone="secondary" className="text-end">
							No ratings yet. Readers rate a book once it is published to the
							Store.
						</Text>
					</div>
				</div>
			</section>

			<section className="grid gap-2">
				<div className="flex items-baseline gap-3">
					<h2 className="m-0 font-serif text-xl font-medium">Chapters</h2>
					<Text size="footnote" tone="secondary">
						{FREE_CHAPTERS} open to everyone · the rest free with an account
					</Text>
				</div>
				<ol className="m-0 grid list-none p-0">
					{shown.map(({ note, ready, free, volume }, index) => {
						const heading =
							volume && volume.id !== lastVolume ? volume.name : null;
						lastVolume = volume?.id ?? null;
						const open = index < FREE_CHAPTERS || free;
						return (
							<li key={note.id} className="grid">
								{heading && (
									<Text weight="semibold" className="mt-3 mb-1">
										{heading}
									</Text>
								)}
								<div className="grid grid-cols-[1.5rem_1fr_auto] items-center gap-3 border-b border-separator py-3">
									<Text size="footnote" tone="secondary">
										{index + 1}
									</Text>
									<Link
										to="/books/read/$id"
										params={{ id }}
										search={{ c: note.id }}
										className="grid min-w-0 gap-0.5 no-underline"
									>
										<Text as="span" className="truncate">
											{note.name}
										</Text>
										<Text size="caption" tone="secondary">
											{day.format(note.updatedAt)} ·{" "}
											{note.words.toLocaleString()} words
										</Text>
									</Link>
									<span className="flex items-center gap-2">
										{open && (
											<span className="rounded-full bg-success/15 px-2.5 py-0.5 text-caption font-semibold text-success">
												Free
											</span>
										)}
										<Button
											size="xs"
											variant="ghost"
											className="font-normal! text-label-secondary!"
											disabled={setChapter.isPending}
											aria-label={`${note.name} is ${ready ? "ready" : "a draft"}`}
											onClick={() =>
												setChapter.mutate({
													id: note.id,
													chapterState: ready ? "draft" : "ready",
												})
											}
										>
											{ready ? "Ready" : "Draft"}
										</Button>
									</span>
								</div>
							</li>
						);
					})}
				</ol>
				{chapters.length > SHOWN && !all && (
					<button
						type="button"
						onClick={() => setAll(true)}
						className="w-fit border-0 bg-transparent p-0 pt-1 text-footnote font-semibold text-accent-text"
					>
						Show all {chapters.length} chapters
					</button>
				)}
				{chapters.length === 0 && (
					<Text tone="secondary">
						Add notes to the folder and they become chapters.
					</Text>
				)}
			</section>

			<section className="grid gap-3">
				<h2 className="m-0 font-serif text-xl font-medium">Information</h2>
				<div className="m-0 grid grid-cols-2 gap-4 sm:grid-cols-4">
					{[
						["Author", config?.penName || "—"],
						["Kind", kind ?? "—"],
						["Length", `${words.toLocaleString()} words`],
						["Chapters", String(chapters.length)],
					].map(([label, value]) => (
						<div key={label} className="grid gap-0.5">
							<Text size="caption" tone="secondary">
								{label}
							</Text>
							<dd
								className="m-0 ms-0! text-subheadline"
								style={{ marginInlineStart: 0 }}
							>
								{value}
							</dd>
						</div>
					))}
				</div>
			</section>
		</article>
	);
}
