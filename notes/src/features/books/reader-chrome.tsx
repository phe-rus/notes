import { IconButton } from "@notables/kernel/components/icon-button";
import { BubbleIcon } from "@passui/icons/bubble";
import { ChevronRightIcon } from "@passui/icons/chevron-right";
import { ListIcon } from "@passui/icons/list";
import { SidebarIcon } from "@passui/icons/sidebar";
import { TextFontIcon } from "@passui/icons/text-font";
import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
} from "@passui/react/breadcrumb";
import { cn } from "@passui/react/cn";
import { Popover, PopoverContent, PopoverTrigger } from "@passui/react/popover";
import { SegmentedControl } from "@passui/react/segmented-control";
import { Slider } from "@passui/react/slider";
import { Tabs, TabsList, TabsTrigger } from "@passui/react/tabs";
import { Text } from "@passui/react/text";
import { Link } from "@tanstack/react-router";
import { Fragment, useEffect, useMemo, useState } from "react";
import { WindowControls } from "@/components/window-controls";
import type { Chapter } from "./book";
import { BookChapters } from "./book-chapters";
import { BookCover } from "./book-cover";
import { ChapterComments } from "./chapter-comments";
import { type ReaderLook, setReaderLook } from "./reader-look";
import { THEMES } from "./reader-theme";
import { useReadingValue } from "./reading-state";

const library = () => ({
	root: document.documentElement,
	aside: document.querySelector('aside[aria-label="Notebook"]'),
});

/** The sidebar steps aside while a book is open, and comes back when it closes. */
export function useImmersive() {
	useEffect(() => {
		const { root, aside } = library();
		const was = root.hasAttribute("data-library-hidden");
		root.setAttribute("data-library-hidden", "");
		aside?.setAttribute("inert", "");
		return () => {
			if (was) return;
			root.removeAttribute("data-library-hidden");
			aside?.removeAttribute("inert");
		};
	}, []);
}

/** The same sidebar turn as every other page, for the moment you want the Library beside the book. */
function toggleLibrary() {
	const { root, aside } = library();
	const hidden = root.toggleAttribute("data-library-hidden");
	aside?.toggleAttribute("inert", hidden);
}

/** A small round button that sits on the page, tinted to whatever page colour is chosen. */
const ROUND = "size-7! rounded-full";
const tint = (ink: string) => ({
	backgroundColor: "rgba(128,128,128,0.16)",
	color: ink,
});

/** The bar over the page: sidebar turn and the trail on the left, contents and text on the right. */
export function ReaderTop({
	bookId,
	from,
	title,
	chapter,
	volume,
	look,
	onContents,
	onComments,
}: {
	bookId: string;
	from?: string;
	title: string;
	chapter: string;
	volume?: string;
	look: ReaderLook;
	onContents: () => void;
	onComments: () => void;
}) {
	const ink = THEMES[look.theme].ink;
	const TINT = tint(ink);
	const trail: { key: string; name: string; link: React.ReactElement }[] = [
		{ key: "library", name: "Library", link: <Link to="/books/library" /> },
		{
			key: "book",
			name: title,
			link: (
				<Link to="/books/book/$id" params={{ id: bookId }} search={{ from }} />
			),
		},
	];
	return (
		<header
			data-tauri-drag-region
			className="absolute inset-x-0 top-0 z-10 flex h-12 items-center gap-2 px-5 select-none"
			style={{ color: ink, "--ink": ink } as React.CSSProperties}
		>
			<WindowControls className="md:hidden md:in-data-library-hidden:flex!" />
			<IconButton
				label="Show library"
				className={ROUND}
				style={TINT}
				onClick={toggleLibrary}
			>
				<SidebarIcon />
			</IconButton>
			<Breadcrumb
				className="min-w-0 grow **:text-(--ink)! [&_a]:opacity-60"
				data-tauri-drag-region
			>
				<BreadcrumbList className="flex-nowrap gap-1.5 px-0 text-subheadline">
					{trail.map((crumb) => (
						<Fragment key={crumb.key}>
							<BreadcrumbItem className="px-0">
								<BreadcrumbLink render={crumb.link} className="px-0">
									{crumb.name}
								</BreadcrumbLink>
							</BreadcrumbItem>
							<BreadcrumbSeparator />
						</Fragment>
					))}
					{volume && (
						<>
							<BreadcrumbItem className="px-0 opacity-60">
								{volume}
							</BreadcrumbItem>
							<BreadcrumbSeparator />
						</>
					)}
					<BreadcrumbItem className="min-w-0 px-0">
						<BreadcrumbPage className="truncate font-semibold">
							{chapter}
						</BreadcrumbPage>
					</BreadcrumbItem>
				</BreadcrumbList>
			</Breadcrumb>
			<IconButton
				label="Comments"
				className={ROUND}
				style={TINT}
				onClick={onComments}
			>
				<BubbleIcon />
			</IconButton>
			<IconButton
				label="Contents"
				className={ROUND}
				style={TINT}
				onClick={onContents}
			>
				<ListIcon />
			</IconButton>
			<TextOptions look={look} />
		</header>
	);
}

const THEME_NAMES = [
	["paper", "Paper"],
	["white", "White"],
	["night", "Night"],
] as const;

/** Page turning, text size, font and page colour behind one Aa button. */
function TextOptions({ look }: { look: ReaderLook }) {
	const TINT = tint(THEMES[look.theme].ink);
	return (
		<Popover placement="bottom-end">
			<PopoverTrigger
				render={
					<IconButton label="Text and page" className={ROUND} style={TINT}>
						<TextFontIcon />
					</IconButton>
				}
			/>
			<PopoverContent className="grid w-64! max-w-[calc(100vw-2rem)] gap-4 rounded-xl! p-3.5! [--squircle-radius:0.75rem]!">
				<SegmentedControl
					aria-label="Page turning"
					value={look.mode}
					onValueChange={(mode) =>
						setReaderLook({ mode: mode as ReaderLook["mode"] })
					}
					options={[
						{ value: "flip", label: "Flip" },
						{ value: "scroll", label: "Scroll" },
					]}
				/>
				<div className="flex items-center gap-3" title="Text size">
					<span className="text-caption text-label-secondary">A</span>
					<Slider
						min={14}
						max={30}
						step={1}
						value={[look.size]}
						onValueChange={([size]) => size && setReaderLook({ size })}
						className="grow"
					/>
					<span className="text-xl leading-none text-label-secondary">A</span>
				</div>
				<SegmentedControl
					aria-label="Font"
					value={look.font}
					onValueChange={(font) =>
						setReaderLook({ font: font as ReaderLook["font"] })
					}
					options={[
						{
							value: "serif",
							label: <span className="font-serif">Serif</span>,
						},
						{ value: "sans", label: <span className="font-sans">Sans</span> },
					]}
				/>
				<div className="flex justify-between gap-2">
					{THEME_NAMES.map(([theme, name]) => (
						<button
							key={theme}
							type="button"
							aria-label={`${name} page`}
							aria-pressed={look.theme === theme}
							onClick={() => setReaderLook({ theme })}
							className="grid flex-1 cursor-pointer justify-items-center gap-1 border-0 bg-transparent p-0"
						>
							<span
								className={cn(
									"grid size-9 place-items-center rounded-full border border-separator font-serif text-footnote",
									look.theme === theme &&
										"outline-2 outline-accent outline-offset-2",
								)}
								style={{
									backgroundColor: THEMES[theme].page,
									color: THEMES[theme].ink,
								}}
							>
								Aa
							</span>
							<span className="text-caption text-label-secondary">{name}</span>
						</button>
					))}
				</div>
			</PopoverContent>
		</Popover>
	);
}

/** Where you are in the whole book: the chapter, a line, and the time left. */
export function ReaderProgress({
	look,
	chapter,
	chapters,
	percent,
	minutesLeft,
}: {
	look: ReaderLook;
	chapter: number;
	chapters: number;
	percent: number;
	minutesLeft: number;
}) {
	const theme = THEMES[look.theme];
	const left =
		minutesLeft < 1
			? "finished"
			: minutesLeft < 60
				? `${minutesLeft} min left`
				: `${Math.floor(minutesLeft / 60)} h ${minutesLeft % 60} min left`;
	return (
		<div
			className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex items-center gap-4 px-6 pb-5 text-caption"
			style={{ color: theme.head }}
		>
			<span className="shrink-0">
				Chapter {chapter} of {chapters}
			</span>
			<span
				className="h-[3px] flex-1 overflow-hidden rounded-full"
				style={{ backgroundColor: theme.spine }}
			>
				<span
					className="block h-full rounded-full bg-accent"
					style={{ width: `${percent}%` }}
				/>
			</span>
			<span className="shrink-0">
				{percent}% · {left}
			</span>
		</div>
	);
}

/** The contents slide in from the right over the page; picking a chapter closes them. */
export function ContentsPanel({
	bookId,
	from,
	title,
	author,
	chapters,
	chapterId,
	chapterName,
	start,
	onClose,
}: {
	chapterId: string;
	chapterName: string;
	start: "contents" | "comments";
	bookId: string;
	from?: string;
	title: string;
	author?: string;
	chapters: Chapter[];
	onClose: () => void;
}) {
	const state = useReadingValue(bookId);
	const [view, setView] = useState<"contents" | "comments">(start);
	const [tab, setTab] = useState<"all" | "unread">("all");
	const read = useMemo(() => new Set(state?.finished ?? []), [state]);
	const names = useMemo(
		() => new Map(chapters.map((c) => [c.note.id, c.note.name])),
		[chapters],
	);
	const unread = chapters.filter((c) => !read.has(c.note.id)).length;
	useEffect(() => {
		const onKey = (event: KeyboardEvent) => {
			if (event.key === "Escape") onClose();
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [onClose]);
	return (
		<>
			<button
				type="button"
				aria-label="Close contents"
				className="absolute inset-0 z-20 cursor-default border-0 bg-black/25"
				onClick={onClose}
			/>
			{/* biome-ignore lint/a11y/useKeyWithClickEvents: links inside already handle the keyboard */}
			<aside
				aria-label="Contents"
				className="absolute inset-y-0 right-0 z-30 flex w-[22rem] max-w-[85%] flex-col bg-background shadow-xl"
				onClick={(event) => {
					if ((event.target as HTMLElement).closest("a")) onClose();
				}}
			>
				<div className="flex items-center justify-between px-4 pt-3">
					<SegmentedControl
						aria-label="Panel"
						value={view}
						onValueChange={(v) =>
							setView(v === "comments" ? "comments" : "contents")
						}
						options={[
							{ value: "contents", label: "Contents" },
							{ value: "comments", label: "Comments" },
						]}
					/>
					<IconButton
						label="Close contents"
						className="size-7! rounded-full bg-fill!"
						onClick={onClose}
					>
						<ChevronRightIcon />
					</IconButton>
				</div>
				{view === "comments" ? (
					<ChapterComments
						bookId={bookId}
						chapterId={chapterId}
						chapterName={chapterName}
						chapterNumber={
							chapters.findIndex((c) => c.note.id === chapterId) + 1
						}
						names={names}
					/>
				) : (
					<>
						<div className="flex items-center gap-3 px-4 pt-3 pb-3">
							<div className="w-10 shrink-0">
								<BookCover title={title} author={author} small />
							</div>
							<div className="grid min-w-0 gap-0.5">
								<span className="truncate font-serif text-base leading-tight">
									{title}
								</span>
								<Text size="caption" tone="secondary">
									{chapters.length.toLocaleString()} chapters ·{" "}
									{(chapters.length - unread).toLocaleString()} read
								</Text>
							</div>
						</div>
						<Tabs
							variant="line"
							tone="accent"
							value={tab}
							onValueChange={(value) =>
								setTab(value === "unread" ? "unread" : "all")
							}
							className="px-4"
						>
							<TabsList>
								<TabsTrigger value="all">All</TabsTrigger>
								<TabsTrigger value="unread">Unread</TabsTrigger>
							</TabsList>
						</Tabs>
						<div className="min-h-0 grow overflow-y-auto px-4 pt-1 pb-4">
							{tab === "unread" && unread === 0 ? (
								<Text size="footnote" tone="secondary" className="pt-3">
									You have read every chapter.
								</Text>
							) : (
								<BookChapters
									bookId={bookId}
									chapters={chapters}
									from={from}
									show={tab === "unread" ? (id) => !read.has(id) : undefined}
								/>
							)}
						</div>
					</>
				)}
			</aside>
		</>
	);
}
