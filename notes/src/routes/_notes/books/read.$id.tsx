import { Text } from "@passui/react/text";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useMemo, useState } from "react";
import { z } from "zod";
import { BookSpread } from "@/components/books/book-spread";
import { ChapterScroll, type Place } from "@/components/books/chapter-pages";
import {
	ContentsPanel,
	ReaderProgress,
	ReaderTop,
} from "@/components/books/reader-chrome";
import { bookQueryOptions, useBook } from "@/features/books/book";
import { blocksOf } from "@/features/books/reader-blocks";
import { useReaderLook } from "@/features/books/reader-look";
import { readerBodyQueryOptions } from "@/features/books/reader-query";
import { THEMES } from "@/features/books/reader-theme";
import {
	readingStateQueryOptions,
	useReadingState,
} from "@/features/books/reading-state";
import { useImmersive } from "@/features/books/use-immersive";

export const Route = createFileRoute("/_notes/books/read/$id")({
	staticData: { title: "Library" },
	validateSearch: z.object({
		c: z.string().optional(),
		from: z.string().optional(),
	}),
	loaderDeps: ({ search }) => ({ c: search.c }),
	loader: async ({ context, params, deps }) => {
		const contents = await context.queryClient.query({
			...bookQueryOptions(params.id),
			staleTime: "static",
		});
		const state = await context.queryClient.query({
			...readingStateQueryOptions(params.id),
			staleTime: "static",
		});
		const chapterId =
			deps.c ?? state.position?.chapterId ?? contents?.chapters[0]?.note.id;
		const chapter = contents?.chapters.find((ch) => ch.note.id === chapterId);
		await context.queryClient.query({
			...readerBodyQueryOptions(params.id, chapter?.note.id),
			staleTime: "static",
		});
	},
	component: RouteComponent,
});

function RouteComponent() {
	const { id } = Route.useParams();
	const { c, from } = Route.useSearch();
	const navigate = useNavigate();
	const { data: contents } = useBook(id);
	const { state, save } = useReadingState(id);
	const look = useReaderLook();
	useImmersive();
	const [panel, setPanel] = useState<"contents" | "comments" | null>(null);
	// Where you are inside the chapter, 0 to 1, for the progress line.
	const [ratio, setRatio] = useState(0);

	const chapters = contents?.chapters ?? [];
	const chapterId = c ?? state?.position?.chapterId ?? chapters[0]?.note.id;
	const index = chapters.findIndex((ch) => ch.note.id === chapterId);
	const chapter = chapters[index];

	const body = useSuspenseQuery(readerBodyQueryOptions(id, chapter?.note.id));
	const blocks = useMemo(() => blocksOf(body.data ?? ""), [body.data]);

	// Where to open: the saved place if it is in this chapter, else the start.
	const start = useMemo<Place>(() => {
		const p = state?.position;
		return p && p.chapterId === chapter?.note.id
			? { block: p.block, ratio: p.ratio }
			: { block: 0, ratio: 0 };
		// Read once per chapter; later saves must not move the page.
	}, [chapter?.note.id, state === undefined]);

	const open = useCallback(
		(chapterId: string) =>
			navigate({
				to: "/books/read/$id",
				params: { id },
				search: { c: chapterId, from },
			}),
		[id, from, navigate],
	);

	const onPlace = useCallback(
		(place: Place, atEnd: boolean) => {
			if (!chapter) return;
			setRatio(place.ratio);
			const finished = state?.finished ?? [];
			save({
				position: { chapterId: chapter.note.id, ...place },
				...(atEnd && !finished.includes(chapter.note.id)
					? { finished: [...finished, chapter.note.id] }
					: {}),
			});
		},
		[chapter, save, state?.finished],
	);

	const onEdge = useCallback(
		(direction: -1 | 1) => {
			const next = chapters[index + direction];
			if (next) void open(next.note.id);
		},
		[chapters, index, open],
	);

	if (!contents)
		return (
			<Text className="p-4 text-muted-foreground">
				This book is not available.
			</Text>
		);
	if (!chapter || state === undefined || body.data === undefined)
		return (
			<Text className="p-4 text-muted-foreground">
				{chapters.length === 0 ? "This book has no chapters yet." : "Opening…"}
			</Text>
		);

	const totalWords = Math.max(
		1,
		chapters.reduce((sum, ch) => sum + ch.note.words, 0),
	);
	const before = chapters
		.slice(0, index)
		.reduce((sum, ch) => sum + ch.note.words, 0);
	const read = before + ratio * chapter.note.words;
	const percent = Math.min(100, Math.round((read / totalWords) * 100));
	const minutesLeft = Math.round(Math.max(0, totalWords - read) / 230);
	const title = contents.book.book?.title || contents.book.name;

	return (
		<div
			className="absolute inset-0 z-30 flex flex-col"
			style={{ backgroundColor: THEMES[look.theme].desk }}
		>
			<ReaderTop
				bookId={id}
				from={from}
				title={title}
				chapter={chapter.note.name}
				volume={chapter.volume?.name}
				look={look}
				onContents={() => setPanel("contents")}
				onComments={() => setPanel("comments")}
			/>
			{look.mode === "flip" ? (
				<BookSpread
					key={chapter.note.id}
					blocks={blocks}
					look={look}
					start={start}
					bookTitle={title}
					chapterTitle={chapter.note.name}
					onPlace={onPlace}
					onEdge={onEdge}
				/>
			) : (
				<ChapterScroll
					key={chapter.note.id}
					blocks={blocks}
					look={look}
					start={start}
					onPlace={onPlace}
					onEdge={onEdge}
				/>
			)}
			<ReaderProgress
				look={look}
				chapter={index + 1}
				chapters={chapters.length}
				percent={percent}
				minutesLeft={minutesLeft}
			/>
			{panel && (
				<ContentsPanel
					bookId={id}
					from={from}
					title={title}
					author={contents.book.book?.penName}
					chapters={chapters}
					chapterId={chapter.note.id}
					start={panel}
					onClose={() => setPanel(null)}
				/>
			)}
		</div>
	);
}
