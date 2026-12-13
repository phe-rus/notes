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
import { Stepper } from "@passui/react/stepper";
import { Tabs, TabsList, TabsTrigger } from "@passui/react/tabs";
import { Text } from "@passui/react/text";
import { Link } from "@tanstack/react-router";
import {
	Fragment,
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { BookChapters } from "@/components/books/book-chapters";
import { BookCover } from "@/components/books/book-cover";
import { ChapterComments } from "@/components/books/chapter-comments";
import { PublicationCover } from "@/components/books/publication-cover";
import { WindowControls } from "@/components/window-controls";
import type {
	LibraryChapter as Chapter,
	LibraryEntry,
} from "@/features/books/library";
import { type ReaderLook, setReaderLook } from "@/features/books/reader-look";
import { THEMES } from "@/features/books/reader-theme";
import { useReadingValue } from "@/features/books/reading-state";

const library = () => ({
	root: document.documentElement,
	aside: document.querySelector('aside[aria-label="Notebook"]'),
});

/** The sidebar steps aside while a book is open, and comes back when it closes. */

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
	fixedLayout = false,
}: {
	bookId: string;
	from?: string;
	title: string;
	chapter: string;
	volume?: string;
	look: ReaderLook;
	onContents: () => void;
	onComments?: () => void;
	fixedLayout?: boolean;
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
				<BreadcrumbList className="min-w-0! flex-nowrap! gap-1.5 px-0 text-subheadline">
					{trail.map((crumb) => (
						<Fragment key={crumb.key}>
							<BreadcrumbItem className="hidden! min-w-0 px-0 md:flex!">
								<BreadcrumbLink
									render={crumb.link}
									className="block max-w-full truncate px-0"
									title={crumb.name}
								>
									{crumb.name}
								</BreadcrumbLink>
							</BreadcrumbItem>
							<BreadcrumbSeparator className="hidden md:flex" />
						</Fragment>
					))}
					{volume && (
						<>
							<BreadcrumbItem className="hidden! min-w-0 px-0 opacity-60 md:flex!">
								{volume}
							</BreadcrumbItem>
							<BreadcrumbSeparator className="hidden md:flex" />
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
				label="Private comments"
				disabled={!onComments}
				title={
					onComments
						? "Private comments"
						: "Discussion is not available for this edition"
				}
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
			{!fixedLayout && <TextOptions look={look} />}
		</header>
	);
}

const THEME_NAMES = [
	["paper", "Paper"],
	["white", "White"],
	["night", "Night"],
] as const;

/** Two or three quiet choices in a flat track, the selection a plain raised chip. */
function Choice({
	label,
	value,
	options,
	onChange,
}: {
	label: string;
	value: string;
	options: { value: string; label: React.ReactNode }[];
	onChange: (value: string) => void;
}) {
	return (
		<Tabs variant="solid" tone="neutral" value={value} onValueChange={onChange}>
			<TabsList aria-label={label} className="w-full">
				{options.map((o) => (
					<TabsTrigger key={o.value} value={o.value} className="flex-1">
						{o.label}
					</TabsTrigger>
				))}
			</TabsList>
		</Tabs>
	);
}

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
			<PopoverContent className="grid w-72! max-w-[calc(100vw-2rem)] gap-4 p-4!">
				<Stepper
					label="Text size"
					size="sm"
					value={look.size}
					min={14}
					max={30}
					step={1}
					labels={{ decrement: "Smaller text", increment: "Larger text" }}
					formatValue={(v) => `${v} pt`}
					onChange={(size) => setReaderLook({ size })}
				/>
				<div className="grid grid-cols-3 gap-2">
					{THEME_NAMES.map(([theme, name]) => (
						<button
							key={theme}
							type="button"
							aria-label={`${name} page`}
							aria-pressed={look.theme === theme}
							onClick={() => setReaderLook({ theme })}
							className="grid cursor-pointer justify-items-center gap-1.5 border-0 bg-transparent p-0"
						>
							<span
								className={cn(
									"grid h-12 w-full place-items-center rounded-xl border font-serif text-lg transition-shadow",
									look.theme === theme
										? "border-accent shadow-[0_0_0_1px_var(--color-accent)]"
										: "border-separator",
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
				<Choice
					label="Font"
					value={look.font}
					onChange={(v) => setReaderLook({ font: v as ReaderLook["font"] })}
					options={[
						{
							value: "serif",
							label: <span className="font-serif">Serif</span>,
						},
						{ value: "sans", label: <span className="font-sans">Sans</span> },
					]}
				/>
				<Choice
					label="Page turning"
					value={look.mode}
					onChange={(v) => setReaderLook({ mode: v as ReaderLook["mode"] })}
					options={[
						{ value: "flip", label: "Flip" },
						{ value: "scroll", label: "Scroll" },
					]}
				/>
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
	entry,
	chapterId,
	start,
	onClose,
}: {
	chapterId: string;
	start: "contents" | "comments";
	bookId: string;
	from?: string;
	title: string;
	author?: string;
	chapters: Chapter[];
	entry?: LibraryEntry;
	onClose: () => void;
}) {
	const state = useReadingValue(bookId);
	const view = start;
	// The panel slides in from the edge and out again, instead of appearing and vanishing.
	const [shown, setShown] = useState(false);
	const timer = useRef(0);
	useEffect(() => {
		const r = requestAnimationFrame(() => setShown(true));
		return () => {
			cancelAnimationFrame(r);
			window.clearTimeout(timer.current);
		};
	}, []);
	const close = useCallback(() => {
		setShown(false);
		window.clearTimeout(timer.current);
		timer.current = window.setTimeout(onClose, 260);
	}, [onClose]);
	const [tab, setTab] = useState<"all" | "unread">("all");
	const read = useMemo(() => new Set(state?.finished ?? []), [state]);
	const unread = chapters.filter((c) => !read.has(c.id)).length;
	useEffect(() => {
		const onKey = (event: KeyboardEvent) => {
			if (event.key === "Escape") close();
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [close]);
	return (
		<>
			<button
				type="button"
				aria-label="Close contents"
				className={cn(
					"absolute inset-0 z-20 cursor-default border-0 bg-black/25 transition-opacity duration-300 motion-reduce:transition-none",
					shown ? "opacity-100" : "opacity-0",
				)}
				onClick={close}
			/>
			{/* biome-ignore lint/a11y/useKeyWithClickEvents: links inside already handle the keyboard */}
			<aside
				aria-label="Contents"
				className={cn(
					"absolute inset-y-0 right-0 z-30 flex w-[22rem] max-w-[85%] flex-col bg-background shadow-xl transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] will-change-transform motion-reduce:transition-none",
					shown ? "translate-x-0" : "translate-x-full",
				)}
				onClick={(event) => {
					if ((event.target as HTMLElement).closest("a")) close();
				}}
			>
				<div className="flex items-center justify-between px-4 pt-3">
					<Text size="subheadline" weight="semibold">
						{start === "comments" ? "Private comments" : "Contents"}
					</Text>
					<IconButton
						label="Close contents"
						className="size-7! rounded-full bg-fill!"
						onClick={close}
					>
						<ChevronRightIcon />
					</IconButton>
				</div>
				{view === "comments" ? (
					<ChapterComments
						bookId={bookId}
						chapterId={chapterId}
						chapterNumber={chapters.findIndex((c) => c.id === chapterId) + 1}
						ids={chapters.map((c) => c.id)}
						from={from}
					/>
				) : (
					<>
						<div className="flex items-center gap-3 px-4 pt-3 pb-3">
							<div className="w-10 shrink-0">
								{entry ? (
									<PublicationCover entry={entry} small />
								) : (
									<BookCover title={title} author={author} small />
								)}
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
							tone="neutral"
							value={tab}
							onValueChange={(value) =>
								setTab(value === "unread" ? "unread" : "all")
							}
							className="px-4"
						>
							<TabsList className="[&_[data-part=indicator]]:bg-label!">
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
