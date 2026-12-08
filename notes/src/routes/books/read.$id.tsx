import { BookIcon } from "@passui/icons/book";
import { ChevronLeftIcon } from "@passui/icons/chevron-left";
import { ChevronRightIcon } from "@passui/icons/chevron-right";
import { LayoutIcon } from "@passui/icons/layout";
import { MoonIcon } from "@passui/icons/moon";
import { TextFontIcon } from "@passui/icons/text-font";
import { Button } from "@passui/react/button";
import { Text } from "@passui/react/text";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useMemo } from "react";
import { z } from "zod";
import { useBook } from "@/features/books/book";
import { BookSpread } from "@/features/books/book-spread";
import { ChapterScroll, type Place } from "@/features/books/chapter-pages";
import { blocksOf } from "@/features/books/reader-blocks";
import { setReaderLook, useReaderLook } from "@/features/books/reader-look";
import { useReadingState } from "@/features/books/reading-state";
import { invokeCommand } from "@/lib/platform";

export const Route = createFileRoute("/books/read/$id")({
	validateSearch: z.object({
		c: z.string().optional(),
		q: z.string().optional(),
	}),
	component: RouteComponent,
});

const THEME_ORDER = ["paper", "white", "night"] as const;

function RouteComponent() {
	const { id } = Route.useParams();
	const { c, q } = Route.useSearch();
	const navigate = useNavigate();
	const { data: contents } = useBook(id);
	const { state, save } = useReadingState(id);
	const look = useReaderLook();

	const chapters = contents?.chapters ?? [];
	const chapterId = c ?? state?.position?.chapterId ?? chapters[0]?.note.id;
	const index = chapters.findIndex((ch) => ch.note.id === chapterId);
	const chapter = chapters[index];

	const body = useQuery({
		queryKey: ["artifact-body", chapter?.note.id],
		enabled: !!chapter,
		queryFn: () =>
			invokeCommand<string>("get_artifact_body", {
				args: { id: chapter?.note.id },
			}),
	});
	const blocks = useMemo(() => blocksOf(body.data ?? ""), [body.data]);

	// Where to open: the saved place if it is in this chapter, else the start.
	const start = useMemo<Place>(() => {
		// Coming from a search: open at the first block that has the words.
		const term = q?.toLowerCase().split(/\s+/)[0];
		if (term) {
			const hit = blocks.findIndex((b) =>
				b.runs.some((r) => r.text.toLowerCase().includes(term)),
			);
			if (hit >= 0) return { block: hit, ratio: 0 };
		}
		const p = state?.position;
		return p && p.chapterId === chapter?.note.id
			? { block: p.block, ratio: p.ratio }
			: { block: 0, ratio: 0 };
		// Read once per chapter; later saves must not move the page.
	}, [chapter?.note.id, state === undefined, body.data === undefined, q]);

	const open = useCallback(
		(chapterId: string) =>
			navigate({
				to: "/books/read/$id",
				params: { id },
				search: { c: chapterId },
			}),
		[id, navigate],
	);

	const onPlace = useCallback(
		(place: Place, atEnd: boolean) => {
			if (!chapter) return;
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

	return (
		<div className="absolute inset-0 flex flex-col">
			<div className="flex items-center gap-1 px-3 py-1.5">
				<Link
					to="/books/book/$id"
					params={{ id }}
					aria-label="Contents"
					className="inline-flex size-8 items-center justify-center rounded-md hover:bg-muted"
				>
					<BookIcon aria-hidden className="size-5" />
				</Link>
				<Text
					size="footnote"
					className="min-w-0 grow truncate text-muted-foreground"
				>
					{contents.book.book?.title} · {chapter.note.name}
				</Text>
				<Button
					size="icon-xs"
					variant="ghost"
					aria-label={
						look.mode === "flip" ? "Switch to scrolling" : "Switch to page flip"
					}
					onClick={() =>
						setReaderLook({ mode: look.mode === "flip" ? "scroll" : "flip" })
					}
				>
					<LayoutIcon />
				</Button>
				<Button
					size="icon-xs"
					variant="ghost"
					aria-label="Smaller text"
					onClick={() => setReaderLook({ size: look.size - 1 })}
				>
					<TextFontIcon className="size-4" />
				</Button>
				<Button
					size="icon-xs"
					variant="ghost"
					aria-label="Larger text"
					onClick={() => setReaderLook({ size: look.size + 1 })}
				>
					<TextFontIcon className="size-6" />
				</Button>
				<Button
					size="icon-xs"
					variant="ghost"
					aria-label="Change page color"
					onClick={() =>
						setReaderLook({
							theme: THEME_ORDER[(THEME_ORDER.indexOf(look.theme) + 1) % 3],
						})
					}
				>
					<MoonIcon />
				</Button>
				<Button
					size="icon-xs"
					variant="ghost"
					aria-label="Previous chapter"
					disabled={index === 0}
					onClick={() => onEdge(-1)}
				>
					<ChevronLeftIcon />
				</Button>
				<Button
					size="icon-xs"
					variant="ghost"
					aria-label="Next chapter"
					disabled={index === chapters.length - 1}
					onClick={() => onEdge(1)}
				>
					<ChevronRightIcon />
				</Button>
			</div>
			{look.mode === "flip" ? (
				<BookSpread
					key={chapter.note.id}
					blocks={blocks}
					look={look}
					start={start}
					bookTitle={contents.book.book?.title ?? ""}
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
		</div>
	);
}
