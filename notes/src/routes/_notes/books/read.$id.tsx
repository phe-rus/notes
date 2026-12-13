import { Text } from "@passui/react/text";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { lazy, Suspense, useCallback, useMemo, useState } from "react";
import { z } from "zod";
import { BookSpread } from "@/components/books/book-spread";
import { ChapterScroll, type Place } from "@/components/books/chapter-pages";
import {
	ContentsPanel,
	ReaderProgress,
	ReaderTop,
} from "@/components/books/reader-chrome";
import {
	chapterQueryOptions,
	permissionsQueryOptions,
	publicationQueryOptions,
} from "@/features/books/library";
import { publicationProgress } from "@/features/books/publication-shelves";
import { useReaderLook } from "@/features/books/reader-look";
import { readerChapterId } from "@/features/books/reader-query";
import { THEMES } from "@/features/books/reader-theme";
import {
	readingStateQueryOptions,
	useReaderPersistence,
	useReadingState,
} from "@/features/books/reading-state";
import { useImmersive } from "@/features/books/use-immersive";

const PdfReader = lazy(() =>
	import("@/components/books/pdf-reader").then((module) => ({
		default: module.PdfReader,
	})),
);

export const Route = createFileRoute("/_notes/books/read/$id")({
	staticData: { title: "Library" },
	validateSearch: z.object({
		c: z.string().optional(),
		from: z.string().optional(),
	}),
	loaderDeps: ({ search }) => ({ c: search.c }),
	loader: async ({ context, params, deps }) => {
		const contents = await context.queryClient.query({
			...publicationQueryOptions(params.id),
			staleTime: "static",
		});
		const state = await context.queryClient.query({
			...readingStateQueryOptions(params.id),
			staleTime: "static",
		});
		const chapterId = readerChapterId(
			contents,
			deps.c,
			state.position?.chapterId,
		);
		if (contents?.format === "pdf") return;
		await Promise.all([
			context.queryClient.query({
				...chapterQueryOptions(contents, chapterId),
				staleTime: "static",
			}),
			context.queryClient.query({
				...permissionsQueryOptions(contents),
				staleTime: "static",
			}),
		]);
	},
	component: RouteComponent,
});

function RouteComponent() {
	const { id } = Route.useParams();
	const { c, from } = Route.useSearch();
	const { data: entry } = useSuspenseQuery(publicationQueryOptions(id));
	if (entry?.format === "pdf")
		return (
			<Suspense fallback={<Text className="p-6">Opening PDF…</Text>}>
				<PdfReader key={id} entry={entry} requested={c} from={from} />
			</Suspense>
		);
	return <TextReader />;
}

function TextReader() {
	const { id } = Route.useParams();
	const { c, from } = Route.useSearch();
	const navigate = useNavigate();
	const { data: contents } = useSuspenseQuery(publicationQueryOptions(id));
	const { data: permissions } = useSuspenseQuery(
		permissionsQueryOptions(contents),
	);
	const { state, save, flush } = useReadingState(id);
	useReaderPersistence(flush);
	const look = useReaderLook();
	useImmersive();
	const [panel, setPanel] = useState<"contents" | "comments" | null>(null);
	// Where you are inside the chapter, 0 to 1, for the progress line.
	const [ratio, setRatio] = useState(0);

	const chapters = contents?.chapters ?? [];
	const chapterId = readerChapterId(contents, c, state.position?.chapterId);
	const index = chapters.findIndex((ch) => ch.id === chapterId);
	const chapter = chapters[index];

	const body = useSuspenseQuery(chapterQueryOptions(contents, chapter?.id));
	const blocks = body.data.blocks;

	// Where to open: the saved place if it is in this chapter, else the start.
	const start = useMemo<Place>(() => {
		const p = state?.position;
		return p && p.chapterId === chapter?.id
			? { block: p.block, ratio: p.ratio }
			: { block: 0, ratio: 0 };
		// Read once per chapter; later saves must not move the page.
	}, [chapter?.id, look.mode, state === undefined]);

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
				position: { chapterId: chapter.id, ...place },
				...(atEnd && !finished.includes(chapter.id)
					? { finished: [...finished, chapter.id] }
					: {}),
			});
		},
		[chapter, save, state?.finished],
	);

	const onEdge = useCallback(
		(direction: -1 | 1) => {
			const next = chapters[index + direction];
			if (next) void open(next.id);
		},
		[chapters, index, open],
	);

	if (!contents || !permissions.read)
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

	const {
		total: totalWords,
		read,
		percent,
	} = publicationProgress(contents, {
		...state,
		position: { chapterId: chapter.id, block: start.block, ratio },
	});
	const minutesLeft = Math.round(Math.max(0, totalWords - read) / 230);
	const title = contents.title;

	return (
		<div
			className="absolute inset-0 z-30 flex flex-col"
			style={{
				backgroundColor: THEMES[look.theme].desk,
				userSelect: permissions.copyText ? "text" : "none",
			}}
			onCopy={(event) => {
				if (!permissions.copyText) event.preventDefault();
			}}
		>
			<ReaderTop
				bookId={id}
				from={from}
				title={title}
				chapter={chapter.title}
				volume={chapter.volume?.name}
				look={look}
				onContents={() => setPanel("contents")}
				onComments={
					contents.origin === "preview" ? () => setPanel("comments") : undefined
				}
			/>
			{look.mode === "flip" ? (
				<BookSpread
					key={chapter.id}
					blocks={blocks}
					look={look}
					start={start}
					bookTitle={title}
					chapterTitle={chapter.title}
					onPlace={onPlace}
					onEdge={onEdge}
				/>
			) : (
				<ChapterScroll
					key={chapter.id}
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
					author={contents.author}
					entry={contents}
					chapters={chapters}
					chapterId={chapter.id}
					start={panel}
					onClose={() => setPanel(null)}
				/>
			)}
		</div>
	);
}
