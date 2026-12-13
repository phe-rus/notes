import { Button } from "@passui/react/button";
import { Dialog, DialogContent, DialogTitle } from "@passui/react/dialog";
import { Input } from "@passui/react/input";
import { Text } from "@passui/react/text";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useMemo, useRef, useState } from "react";
import { BookSpread } from "@/components/books/book-spread";
import { ChapterScroll, type Place } from "@/components/books/chapter-pages";
import { ReaderProgress, TextOptions } from "@/components/books/reader-chrome";
import { WindowControls } from "@/components/window-controls";
import {
	chapterQueryOptions,
	publicationQueryOptions,
} from "@/features/books/library";
import { useReaderLook } from "@/features/books/reader-look";
import { useReaderSelection } from "@/features/books/reader-selection";
import { THEMES } from "@/features/books/reader-theme";
import {
	readingStateQueryOptions,
	useReadingState,
} from "@/features/books/reading-state";
import { useImmersive } from "@/features/books/use-immersive";
import { messageOf } from "@/features/security/status";
import { invokeCommand } from "@/lib/platform";
export const Route = createFileRoute("/_notes/books/read/$id")({
	staticData: { title: "Reader" },
	validateSearch: (s: Record<string, unknown>) => ({
		c: typeof s.c === "string" ? s.c : undefined,
		b:
			typeof s.b === "number" && Number.isInteger(s.b) && s.b >= 0
				? s.b
				: undefined,
		from: typeof s.from === "string" ? s.from : undefined,
	}),
	loaderDeps: ({ search }) => ({ c: search.c }),
	loader: async ({ context, params, deps }) => {
		const entry = await context.queryClient.query({
			...publicationQueryOptions(params.id),
			staleTime: "static",
		});
		const state = await context.queryClient.query({
			...readingStateQueryOptions(params.id),
			staleTime: "static",
		});
		const chapter =
			entry?.chapters.find(
				(c) => c.id === (deps.c ?? state.position?.chapterId),
			) ?? entry?.chapters[0];
		await context.queryClient.query({
			...chapterQueryOptions(entry, chapter?.id),
			staleTime: "static",
		});
	},
	component: RouteComponent,
});
function RouteComponent() {
	const { id } = Route.useParams();
	const { c, b } = Route.useSearch();
	const navigate = Route.useNavigate();
	const { data: entry } = useSuspenseQuery(publicationQueryOptions(id));
	const { state, save } = useReadingState(id);
	const chapter =
		entry?.chapters.find((ch) => ch.id === (c ?? state.position?.chapterId)) ??
		entry?.chapters[0];
	const { data: content } = useSuspenseQuery(
		chapterQueryOptions(entry, chapter?.id),
	);
	const look = useReaderLook();
	useImmersive();
	const [panel, setPanel] = useState<
		"contents" | "annotations" | "search" | null
	>(null);
	const [query, setQuery] = useState("");
	const [search, setSearch] = useState("");
	const [note, setNote] = useState("");
	const selection = useReaderSelection();
	const [ratio, setRatio] = useState(0);
	const [controls, setControls] = useState(true);
	const annotations = state.annotations.filter(
		(a) => a.chapterId === chapter?.id,
	);
	const blocks = useMemo(
		() =>
			content.blocks.map((block) => ({
				...block,
				highlights: annotations
					.filter(
						(a) =>
							a.kind === "highlight" &&
							block.runs.some((r) => r.text.includes(a.quote)),
					)
					.map((a) => a.quote),
			})),
		[content.blocks, state.annotations, chapter?.id],
	);
	const landing = useRef<{ key: string; place: Place }>({
		key: "",
		place: { block: 0, ratio: 0 },
	});
	const key = `${id}:${chapter?.id}:${b ?? ""}`;
	if (landing.current.key !== key) {
		const saved =
			state.position?.chapterId === chapter?.id ? state.position : null;
		const quoteBlock = saved?.quote
			? blocks.findIndex((block) =>
					block.runs.some((r) => r.text.includes(saved.quote!)),
				)
			: -1;
		landing.current = {
			key,
			place: {
				block: Math.min(
					blocks.length - 1,
					Math.max(
						0,
						b ?? (quoteBlock >= 0 ? quoteBlock : (saved?.block ?? 0)),
					),
				),
				ratio: saved?.ratio ?? 0,
			},
		};
	}
	const results = useQuery({
		queryKey: ["book-search-text", id, search],
		queryFn: () =>
			invokeCommand<{ chapterId: string; block: number; text: string }[]>(
				"books_search_text",
				{ args: { id, query: search } },
			),
		enabled: !!search && entry?.origin !== "preview",
		retry: false,
	});
	const open = useCallback(
		(chapterId: string, block?: number) => {
			setPanel(null);
			void navigate({
				to: "/books/read/$id",
				params: { id },
				search: { c: chapterId, b: block },
			});
		},
		[id, navigate],
	);
	const onPlace = useCallback(
		(place: Place, atEnd: boolean) => {
			if (!chapter) return;
			setRatio(place.ratio);
			const quote = content.blocks[place.block]?.runs
				.map((r) => r.text)
				.join("")
				.slice(0, 160);
			save({
				position: { chapterId: chapter.id, ...place, quote },
				...(atEnd && !state.finished.includes(chapter.id)
					? { finished: [...state.finished, chapter.id] }
					: {}),
			});
		},
		[chapter, content.blocks, save, state.finished],
	);
	const index = entry?.chapters.findIndex((ch) => ch.id === chapter?.id) ?? 0;
	const edge = useCallback(
		(direction: -1 | 1) => {
			const next = entry?.chapters[index + direction];
			if (next) open(next.id);
		},
		[entry, index, open],
	);
	const addAnnotation = (kind: "bookmark" | "highlight" | "note") => {
		if (!chapter) return;
		const quote =
			selection?.quote ??
			content.blocks[landing.current.place.block]?.runs
				.map((r) => r.text)
				.join("")
				.slice(0, 160) ??
			"";
		save({
			annotations: [
				...state.annotations,
				{
					id: crypto.randomUUID(),
					chapterId: chapter.id,
					quote,
					note,
					kind,
					at: Date.now(),
				},
			],
		});
		setNote("");
	};
	if (!entry || !chapter)
		return (
			<Text className="p-6" tone="secondary">
				This book has no available reading content.
			</Text>
		);
	const theme = THEMES[look.theme];
	const total = Math.max(1, entry.words);
	const before = entry.chapters
		.slice(0, index)
		.reduce((n, ch) => n + ch.words, 0);
	const percent = Math.min(
		100,
		Math.round(((before + ratio * chapter.words) / total) * 100),
	);
	return (
		<div
			data-consumer-reader
			className="absolute inset-0 z-30 flex min-w-0 flex-col overflow-hidden"
			style={{ backgroundColor: theme.desk, color: theme.ink }}
		>
			<header
				className="absolute inset-x-0 top-0 z-20 flex min-w-0 flex-wrap items-center gap-2 px-3 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 transition-opacity"
				style={{
					opacity: controls ? 1 : 0,
					pointerEvents: controls ? "auto" : "none",
				}}
			>
				<WindowControls />
				<Link
					to="/books/book/$id"
					params={{ id }}
					className="rounded-full bg-paper/80 px-3 py-1.5 text-footnote text-label no-underline"
				>
					Back
				</Link>
				<span className="min-w-0 flex-1 truncate text-footnote font-medium">
					{entry.title}
				</span>
				<Button
					size="icon-xs"
					variant="secondary"
					aria-label="Contents"
					onClick={() => setPanel("contents")}
				>
					☰
				</Button>
				<TextOptions look={look} />
				<Button
					size="icon-xs"
					variant="secondary"
					aria-label="Search in book"
					onClick={() => setPanel("search")}
				>
					⌕
				</Button>
				<Button
					size="icon-xs"
					variant="secondary"
					aria-label="Bookmarks and notes"
					onClick={() => setPanel("annotations")}
				>
					☆
				</Button>
			</header>
			<button
				type="button"
				aria-label={
					controls ? "Hide reading controls" : "Show reading controls"
				}
				className="absolute right-3 bottom-12 z-20 size-8 rounded-full bg-paper/70 text-label"
				onClick={() => setControls(!controls)}
			>
				···
			</button>
			{selection && (
				<div className="absolute inset-x-4 bottom-16 z-20 mx-auto flex w-fit max-w-[calc(100%-2rem)] flex-wrap gap-1 rounded-2xl bg-paper p-2 shadow-lg">
					<Button
						size="xs"
						onMouseDown={(e) => e.preventDefault()}
						onClick={() => addAnnotation("highlight")}
					>
						Highlight
					</Button>
					<Button
						size="xs"
						variant="secondary"
						onMouseDown={(e) => e.preventDefault()}
						onClick={() => setPanel("annotations")}
					>
						Add private note
					</Button>
				</div>
			)}
			{look.mode === "flip" ? (
				<BookSpread
					key={key + look.mode}
					blocks={blocks}
					look={look}
					start={landing.current.place}
					bookTitle={entry.title}
					chapterTitle={chapter.title}
					onPlace={onPlace}
					onEdge={edge}
				/>
			) : (
				<ChapterScroll
					key={key + look.mode}
					blocks={blocks}
					look={look}
					start={landing.current.place}
					onPlace={onPlace}
					onEdge={edge}
				/>
			)}
			<ReaderProgress
				look={look}
				chapter={index + 1}
				chapters={entry.chapters.length}
				percent={percent}
				minutesLeft={Math.round((total - before - ratio * chapter.words) / 230)}
			/>
			<Dialog
				open={!!panel}
				onOpenChange={({ open }) => {
					if (!open) setPanel(null);
				}}
			>
				<DialogContent className="mx-4 max-h-[80dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl p-4">
					<DialogTitle>
						{panel === "contents"
							? "Contents"
							: panel === "search"
								? "Search this book"
								: "Bookmarks, highlights and private notes"}
					</DialogTitle>
					{panel === "contents" ? (
						<div className="flex flex-col divide-y divide-separator/50">
							{entry.chapters.map((ch, i) => (
								<button
									key={ch.id}
									type="button"
									onClick={() => open(ch.id)}
									className="flex min-h-11 gap-3 py-2 text-start text-footnote"
								>
									<span className="text-label-tertiary">{i + 1}</span>
									<span>{ch.title}</span>
								</button>
							))}
						</div>
					) : panel === "search" ? (
						<div className="flex flex-col gap-3">
							<form
								className="flex gap-2"
								onSubmit={(e) => {
									e.preventDefault();
									setSearch(query.trim());
								}}
							>
								<Input
									aria-label="Search text"
									value={query}
									onChange={(e) => setQuery(e.target.value)}
									placeholder="Find in this book"
								/>
								<Button size="sm">Find</Button>
							</form>
							{entry.origin === "preview" && (
								<Text size="footnote" tone="secondary">
									Use Notes search to search this private manuscript.
								</Text>
							)}
							{results.isFetching && <Text role="status">Searching…</Text>}
							{results.isError && (
								<Text role="alert" tone="danger">
									{messageOf(results.error)}
								</Text>
							)}
							{results.data?.map((hit, i) => (
								<button
									key={`${hit.chapterId}:${hit.block}:${i}`}
									type="button"
									className="rounded-lg bg-fill/50 p-3 text-start text-footnote"
									onClick={() => open(hit.chapterId, hit.block)}
								>
									{hit.text}
								</button>
							))}
							{search && results.data?.length === 0 && <Text>No matches.</Text>}
						</div>
					) : (
						<div className="flex flex-col gap-3">
							<Text size="caption" tone="secondary">
								These notes are private, sealed library annotations—not public
								comments.
							</Text>
							<Button
								size="sm"
								variant="secondary"
								onClick={() => addAnnotation("bookmark")}
							>
								Bookmark this place
							</Button>
							<Input
								aria-label="Private reading note"
								placeholder="Your private note"
								value={note}
								onChange={(e) => setNote(e.target.value)}
							/>
							<Button
								size="sm"
								disabled={!note.trim()}
								onClick={() => addAnnotation("note")}
							>
								Save private note
							</Button>
							{state.annotations.map((annotation) => (
								<div
									key={annotation.id}
									className="flex flex-col gap-2 rounded-xl bg-fill/40 p-3"
								>
									<button
										type="button"
										className="text-start text-footnote"
										onClick={() => {
											const target = entry.chapters.find(
												(ch) => ch.id === annotation.chapterId,
											);
											if (target)
												open(
													target.id,
													annotation.chapterId === chapter.id
														? blocks.findIndex((block) =>
																block.runs.some((r) =>
																	r.text.includes(annotation.quote),
																),
															)
														: undefined,
												);
										}}
									>
										<span className="block font-semibold">
											{annotation.kind === "bookmark"
												? "Bookmark"
												: annotation.kind === "highlight"
													? "Highlight"
													: "Private note"}
										</span>
										<span className="line-clamp-3">{annotation.quote}</span>
										{annotation.note && (
											<span className="mt-1 block text-label-secondary">
												{annotation.note}
											</span>
										)}
									</button>
									<Button
										size="xs"
										variant="ghost"
										className="self-end"
										onClick={() =>
											save({
												annotations: state.annotations.filter(
													(a) => a.id !== annotation.id,
												),
											})
										}
									>
										Remove
									</Button>
								</div>
							))}
						</div>
					)}
				</DialogContent>
			</Dialog>
		</div>
	);
}
