import { BookIcon } from "@passui/icons/book";
import { LockIcon } from "@passui/icons/lock";
import { Button, buttonVariants } from "@passui/react/button";
import { cn } from "@passui/react/cn";
import { Select } from "@passui/react/select";
import { Switch } from "@passui/react/switch";
import { Text } from "@passui/react/text";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useCallback, useMemo, useState } from "react";
import { BookCover } from "@/components/books/book-cover";
import { BookSpread } from "@/components/books/book-spread";
import { ChapterScroll } from "@/components/books/chapter-pages";
import { FlatChoice } from "@/components/flat-choice";
import {
	BOOK_KINDS,
	contentsOf,
	LANGUAGES,
	MATTER_KEY,
} from "@/features/books/book";
import { blocksOf } from "@/features/books/reader-blocks";
import { setReaderLook, useReaderLook } from "@/features/books/reader-look";
import { THEMES } from "@/features/books/reader-theme";
import type { Artifact, BookConfig } from "@/features/notebooks/notebook";
import { invokeCommand } from "@/lib/platform";

/** About 230 words a minute, spoken as hours and minutes. */
function readingTime(words: number) {
	const minutes = Math.max(1, Math.round(words / 230));
	return minutes < 60
		? `${minutes} min`
		: `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

const FIRST = 8;
/** Reading always opens at the top; the reader redraws itself if this is a new object each time. */
const START = { block: 0, ratio: 0 };
const NOTHING = () => {};

/**
 * A chapter in the real reader, inside the page: the same pages, flip or scroll, and the same
 * look settings the reader keeps for this device. Nothing here saves a reading position.
 */
function Reading({
	chapters,
	title,
}: {
	chapters: ReturnType<typeof contentsOf>["chapters"];
	title: string;
}) {
	const look = useReaderLook();
	const [picked, setPicked] = useState<string | null>(null);
	const index = Math.max(
		0,
		chapters.findIndex((c) => c.note.id === picked),
	);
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
	const onEdge = useCallback(
		(direction: -1 | 1) => {
			const next = chapters[index + direction];
			if (next) setPicked(next.note.id);
		},
		[chapters, index],
	);
	if (!chapter)
		return (
			<Text size="subheadline" tone="secondary" className="px-1 py-6">
				There is nothing to read yet. Add a note to the Manuscript.
			</Text>
		);
	return (
		<div className="grid gap-3">
			<div className="flex flex-wrap items-center gap-2">
				<div className="min-w-0 grow basis-56">
					<Select
						aria-label="Chapter to read"
						value={chapter.note.id}
						items={chapters.map((c) => ({
							value: c.note.id,
							label: c.note.name,
						}))}
						onValueChange={(id) => id && setPicked(id)}
					/>
				</div>
				<FlatChoice
					label="Reader theme"
					value={look.theme}
					onChange={(theme) =>
						setReaderLook({ theme: theme as typeof look.theme })
					}
					options={[
						{ value: "paper", label: "Paper" },
						{ value: "white", label: "White" },
						{ value: "night", label: "Night" },
					]}
				/>
				<FlatChoice
					label="Reading mode"
					value={look.mode}
					onChange={(mode) => setReaderLook({ mode: mode as typeof look.mode })}
					options={[
						{ value: "flip", label: "Pages" },
						{ value: "scroll", label: "Scroll" },
					]}
				/>
				<Button
					type="button"
					variant="ghost"
					size="xs"
					className="rounded-full"
					aria-label="Smaller text"
					onClick={() => setReaderLook({ size: Math.max(14, look.size - 2) })}
				>
					A−
				</Button>
				<Button
					type="button"
					variant="ghost"
					size="xs"
					className="rounded-full"
					aria-label="Larger text"
					onClick={() => setReaderLook({ size: Math.min(30, look.size + 2) })}
				>
					A+
				</Button>
			</div>
			<div
				className="relative flex h-[34rem] flex-col overflow-hidden rounded-3xl shadow-[0_0_0_0.5px_var(--color-separator)]"
				style={{ backgroundColor: THEMES[look.theme].desk }}
			>
				<div className="absolute inset-0 flex flex-col">
					{look.mode === "flip" ? (
						<BookSpread
							key={chapter.note.id}
							blocks={blocks}
							look={look}
							start={START}
							bookTitle={title}
							chapterTitle={chapter.note.name}
							onPlace={NOTHING}
							onEdge={onEdge}
						/>
					) : (
						<ChapterScroll
							key={chapter.note.id}
							blocks={blocks}
							look={look}
							start={START}
							onPlace={NOTHING}
							onEdge={onEdge}
						/>
					)}
				</div>
			</div>
		</div>
	);
}

/**
 * The book as a reader will meet it: the cover, the title and author, the story, the facts, and the
 * notes in order, with which are free, which ask for a sign-in, and which are still drafts that
 * readers will not see. It draws from the details as they are typed, before they are saved.
 */
export function BookPreview({
	folder,
	artifacts,
	book,
}: {
	folder: Artifact;
	artifacts: Artifact[];
	/** The details as they stand now, saved or not. */
	book: BookConfig;
}) {
	const [view, setView] = useState<"page" | "reading">("page");
	const [drafts, setDrafts] = useState(true);
	const [all, setAll] = useState(false);
	const { chapters, words } = useMemo(
		() => contentsOf(artifacts, folder),
		[artifacts, folder],
	);
	const matter = (names: string[]) =>
		artifacts
			.filter(
				(a) =>
					a.parentId === folder.id &&
					a.kind === "file" &&
					names.includes(String(a.props[MATTER_KEY])),
			)
			.map((a) => a.name);
	const front = matter([
		"copyright",
		"dedication",
		"epigraph",
		"foreword",
		"front",
	]);
	const back = matter(["acknowledgments", "aboutAuthor", "alsoBy", "back"]);
	const shown = drafts ? chapters : chapters.filter((c) => c.ready);
	const list = all ? shown : shown.slice(0, FIRST);
	const kind = BOOK_KINDS.find((k) => k.value === book.kind)?.label;
	const language = LANGUAGES.find((l) => l.value === book.language)?.label;
	const facts = [
		["Kind", kind],
		["Length", `${words.toLocaleString()} words · ${readingTime(words)}`],
		["Notes", chapters.length.toLocaleString()],
		["Language", language],
	].filter((f): f is [string, string] => Boolean(f[1]));
	let last: string | null = "";
	const switcher = (
		<FlatChoice
			label="What to preview"
			value={view}
			onChange={(v) => setView(v as "page" | "reading")}
			options={[
				{ value: "page", label: "Book page" },
				{ value: "reading", label: "Reading" },
			]}
		/>
	);
	if (view === "reading")
		return (
			<div className="grid max-w-2xl gap-4">
				<div className="flex flex-wrap items-center justify-between gap-3 px-1">
					{switcher}
					<Text size="footnote" tone="secondary">
						The real reader, on any note. Nothing here is saved.
					</Text>
				</div>
				<Reading chapters={chapters} title={book.title || folder.name} />
			</div>
		);

	return (
		<div className="grid max-w-2xl gap-4">
			<div className="flex flex-wrap items-center justify-between gap-3 px-1">
				{switcher}
				<div className="flex shrink-0 items-center gap-3">
					<Switch
						size="sm"
						checked={drafts}
						label="Show drafts"
						onCheckedChange={setDrafts}
					>
						Show drafts
					</Switch>
					<Link
						to="/books/read/$id"
						params={{ id: folder.id }}
						search={{}}
						className={cn(
							buttonVariants({ variant: "secondary", size: "xs" }),
							"rounded-full no-underline",
						)}
					>
						<BookIcon className="size-3.5" />
						Open in the reader
					</Link>
				</div>
			</div>

			<article className="grid gap-7 rounded-3xl bg-paper p-7 shadow-[0_0_0_0.5px_var(--color-separator),0_8px_24px_-12px_rgba(40,30,0,0.18)]">
				<div className="grid items-start gap-6 sm:grid-cols-[9rem_1fr]">
					<BookCover
						title={book.title || folder.name}
						author={book.penName || undefined}
						imageId={book.coverBlobId}
						feature
						className="w-36"
					/>
					<div className="grid min-w-0 gap-2">
						<h1 className="m-0 font-serif text-2xl leading-tight font-medium">
							{book.title || folder.name}
						</h1>
						{book.subtitle && (
							<Text size="subheadline" tone="secondary">
								{book.subtitle}
							</Text>
						)}
						<span
							className={cn(
								"w-fit text-subheadline font-medium",
								book.penName ? "text-accent-text" : "text-label-tertiary",
							)}
						>
							{book.penName || "Your author name"}
						</span>
						{book.series && (
							<Text size="footnote" tone="secondary">
								{book.series}
								{book.seriesNumber ? ` · Book ${book.seriesNumber}` : ""}
							</Text>
						)}
						<div className="flex flex-wrap items-center gap-2 pt-1.5">
							<span className="inline-flex h-8 items-center gap-1.5 rounded-full bg-accent px-3.5 text-footnote font-semibold text-on-accent shadow-sm">
								<BookIcon className="size-3.5" />
								Read
							</span>
						</div>
						{book.genres.length > 0 && (
							<div className="flex flex-wrap gap-1.5 pt-1.5">
								{book.genres.map((g) => (
									<span
										key={g}
										className="rounded-full bg-fill px-2.5 py-0.5 text-caption text-label-secondary"
									>
										{g}
									</span>
								))}
							</div>
						)}
						{book.synopsis ? (
							<p className="m-0 max-w-prose pt-1.5 font-serif text-subheadline leading-relaxed text-label">
								{book.synopsis}
							</p>
						) : (
							<Text
								size="subheadline"
								tone="secondary"
								className="pt-1.5 text-label-tertiary"
							>
								No description yet. Add one in Overview.
							</Text>
						)}
						{book.warnings.length > 0 && (
							<Text size="footnote" tone="secondary" className="pt-1">
								Contains: {book.warnings.join(", ")}
							</Text>
						)}
						<div className="m-0 flex flex-wrap gap-x-6 gap-y-2 pt-2">
							{facts.map(([label, value]) => (
								<div key={label} className="grid gap-px">
									<span className="text-caption text-label-secondary">
										{label}
									</span>
									<span className="text-footnote">{value}</span>
								</div>
							))}
						</div>
					</div>
				</div>

				<section className="grid gap-2">
					<div className="flex items-baseline gap-3">
						<h2 className="m-0 font-serif text-lg font-medium">Contents</h2>
						<Text size="caption" tone="secondary">
							{chapters.length.toLocaleString()}
						</Text>
					</div>
					{front.length > 0 && (
						<Text size="footnote" tone="secondary">
							Opens with {front.join(", ")}
						</Text>
					)}
					{shown.length === 0 ? (
						<Text size="subheadline" tone="secondary" className="py-3">
							Nothing is Ready yet. Mark notes Ready in Manuscript and they
							appear here.
						</Text>
					) : (
						<ol className="m-0 grid list-none gap-0.5 p-0">
							{list.map((c) => {
								const index = chapters.indexOf(c);
								const free = index < book.freeCount;
								const heading = c.volume?.id ?? null;
								const newGroup = heading !== last;
								last = heading;
								return (
									<li key={c.note.id} className="contents">
										{newGroup && c.volume && (
											<Text
												size="footnote"
												weight="semibold"
												tone="secondary"
												className="pt-3 pb-0.5"
											>
												{c.volume.name}
											</Text>
										)}
										<div
											className={cn(
												"flex items-center gap-3 rounded-lg px-2 py-1.5",
												!c.ready && "opacity-55",
											)}
										>
											{book.numbered && (
												<span className="w-6 text-end text-footnote text-label-tertiary tabular-nums">
													{index + 1}
												</span>
											)}
											<span className="min-w-0 grow truncate text-subheadline">
												{c.note.name}
											</span>
											{!c.ready ? (
												<span className="text-footnote text-label-tertiary">
													Not published yet
												</span>
											) : free ? (
												<span className="text-footnote font-semibold text-accent-text">
													Free
												</span>
											) : (
												<span className="inline-flex items-center gap-1 text-footnote text-label-tertiary">
													<LockIcon className="size-3" />
													Sign in
												</span>
											)}
										</div>
									</li>
								);
							})}
						</ol>
					)}
					{!all && shown.length > FIRST && (
						<div>
							<Button
								type="button"
								variant="ghost"
								size="xs"
								className="rounded-full font-normal! text-label-secondary"
								onClick={() => setAll(true)}
							>
								{shown.length - FIRST} more
							</Button>
						</div>
					)}
					{back.length > 0 && (
						<Text size="footnote" tone="secondary">
							Ends with {back.join(", ")}
						</Text>
					)}
				</section>
			</article>
		</div>
	);
}
