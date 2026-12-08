import { BookIcon } from "@passui/icons/book";
import { CheckmarkCircleIcon } from "@passui/icons/checkmark-circle";
import { ChevronRightIcon } from "@passui/icons/chevron-right";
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
import { BookCover } from "@/features/books/book-cover";
import { useReadingAll } from "@/features/books/reading-all";

export const Route = createFileRoute("/_notes/books/book/$id")({
	staticData: { title: "Library" },
	component: RouteComponent,
});

/** A book's own page, as the design draws it: cover, title, author, the way in, the story, then chapters. */
function RouteComponent() {
	const { id } = Route.useParams();
	const { data } = useBook(id);
	const setChapter = useSetChapter();
	const [more, setMore] = useState(false);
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
	let lastVolume: string | null = null;

	return (
		<article className="mx-auto grid w-full max-w-4xl gap-8 px-6 pt-3 pb-10">
			<div className="grid items-start gap-6 md:grid-cols-[11rem_1fr]">
				<BookCover
					title={title}
					author={config?.penName}
					feature
					className="w-44"
				/>
				<div className="grid min-w-0 gap-2.5">
					<nav
						aria-label="Breadcrumb"
						className="flex items-center gap-1 text-footnote text-label-secondary"
					>
						<Link to="/books/library" className="no-underline">
							Library
						</Link>
						{kind && (
							<>
								<ChevronRightIcon className="size-3" />
								<span>{kind}</span>
							</>
						)}
					</nav>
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
					{config?.originality?.basis === "own" && (
						<div className="flex gap-2 pt-1">
							<span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2.5 py-1 text-caption font-semibold text-success">
								<CheckmarkCircleIcon className="size-3" />
								Original
							</span>
						</div>
					)}
				</div>
			</div>

			<div className="grid gap-3">
				<h2 className="m-0 font-serif text-xl font-medium">Chapters</h2>
				<ol className="m-0 grid list-none gap-0.5 p-0">
					{chapters.map(({ note, ready, volume }) => {
						const heading =
							volume && volume.id !== lastVolume ? volume.name : null;
						lastVolume = volume?.id ?? null;
						return (
							<li key={note.id} className="grid gap-0.5">
								{heading && (
									<Text weight="semibold" className="mt-3">
										{heading}
									</Text>
								)}
								<div className="flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-fill/50">
									<Link
										to="/books/read/$id"
										params={{ id }}
										search={{ c: note.id }}
										className="min-w-0 grow truncate no-underline"
									>
										{note.name}
									</Link>
									<Text size="footnote" tone="secondary">
										{note.words.toLocaleString()} words
									</Text>
									<Button
										size="xs"
										variant={ready ? "secondary" : "ghost"}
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
								</div>
							</li>
						);
					})}
				</ol>
				{chapters.length === 0 && (
					<Text tone="secondary">
						Add notes to the folder and they become chapters.
					</Text>
				)}
			</div>
		</article>
	);
}
