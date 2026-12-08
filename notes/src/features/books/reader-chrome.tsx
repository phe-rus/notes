import { IconButton } from "@notables/kernel/components/icon-button";
import { ChevronLeftIcon } from "@passui/icons/chevron-left";
import { ChevronRightIcon } from "@passui/icons/chevron-right";
import { ListIcon } from "@passui/icons/list";
import { TextFontIcon } from "@passui/icons/text-font";
import { cn } from "@passui/react/cn";
import {
	Popover,
	PopoverContent,
	PopoverTitle,
	PopoverTrigger,
} from "@passui/react/popover";
import { Text } from "@passui/react/text";
import { Link } from "@tanstack/react-router";
import { type ReactNode, useEffect } from "react";
import { WindowControls } from "@/components/window-controls";
import type { Chapter } from "./book";
import { BookChapters } from "./book-chapters";
import { BookCover } from "./book-cover";
import { type ReaderLook, setReaderLook } from "./reader-look";
import { THEMES } from "./reader-theme";

/** The sidebar steps aside while a book is open, and comes back when it closes. */
export function useImmersive() {
	useEffect(() => {
		const root = document.documentElement;
		const aside = document.querySelector('aside[aria-label="Notebook"]');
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

/** A round button that sits on the page, tinted to whatever page colour is chosen. */
const ROUND = "size-10! rounded-full";
const tint = (ink: string) => ({
	backgroundColor: "rgba(128,128,128,0.16)",
	color: ink,
});

export function ReaderTop({
	bookId,
	from,
	label,
	look,
	onContents,
}: {
	bookId: string;
	from?: string;
	label: string;
	look: ReaderLook;
	onContents: () => void;
}) {
	const ink = THEMES[look.theme].ink;
	const TINT = tint(ink);
	return (
		<header
			data-tauri-drag-region
			className="absolute inset-x-0 top-0 z-10 flex h-16 items-center gap-3 px-6 select-none"
			style={{ color: ink }}
		>
			<WindowControls />
			<Link
				to="/books/book/$id"
				params={{ id: bookId }}
				search={{ from }}
				aria-label="Back to the book"
				className={cn(
					ROUND,
					"inline-flex items-center justify-center text-inherit no-underline",
				)}
				style={TINT}
			>
				<ChevronLeftIcon className="size-4" />
			</Link>
			<span
				data-tauri-drag-region
				className="min-w-0 grow truncate text-footnote opacity-70"
			>
				{label}
			</span>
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

const choice = (on: boolean) =>
	cn(
		"h-8 flex-1 rounded-lg border-0 px-2 text-footnote font-medium",
		on ? "bg-accent text-on-accent" : "bg-fill text-label",
	);

function Row({ label, children }: { label: string; children: ReactNode }) {
	return (
		<div className="grid gap-1.5">
			<Text size="caption" tone="secondary">
				{label}
			</Text>
			<div className="flex gap-1.5">{children}</div>
		</div>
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
			<PopoverContent className="grid w-72! max-w-[calc(100vw-2rem)] gap-3 rounded-lg! p-3! [--squircle-radius:0.5rem]!">
				<PopoverTitle className="text-subheadline! font-semibold!">
					Text and page
				</PopoverTitle>
				<Row label="Page turning">
					{(["flip", "scroll"] as const).map((mode) => (
						<button
							key={mode}
							type="button"
							className={choice(look.mode === mode)}
							onClick={() => setReaderLook({ mode })}
						>
							{mode === "flip" ? "Flip" : "Scroll"}
						</button>
					))}
				</Row>
				<Row label="Text size">
					<button
						type="button"
						aria-label="Smaller text"
						className={choice(false)}
						onClick={() => setReaderLook({ size: look.size - 1 })}
					>
						A−
					</button>
					<span className="grid min-w-10 place-items-center text-footnote tabular-nums">
						{look.size}
					</span>
					<button
						type="button"
						aria-label="Larger text"
						className={choice(false)}
						onClick={() => setReaderLook({ size: look.size + 1 })}
					>
						A+
					</button>
				</Row>
				<Row label="Font">
					{(["serif", "sans"] as const).map((font) => (
						<button
							key={font}
							type="button"
							className={choice(look.font === font)}
							onClick={() => setReaderLook({ font })}
						>
							{font === "serif" ? "Serif" : "Sans"}
						</button>
					))}
				</Row>
				<Row label="Page colour">
					{(["paper", "white", "night"] as const).map((theme) => (
						<button
							key={theme}
							type="button"
							className={choice(look.theme === theme)}
							onClick={() => setReaderLook({ theme })}
						>
							{theme[0]?.toUpperCase()}
							{theme.slice(1)}
						</button>
					))}
				</Row>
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
			className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex items-center gap-4 px-6 pb-6 text-[13px]"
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
	onClose,
}: {
	bookId: string;
	from?: string;
	title: string;
	author?: string;
	chapters: Chapter[];
	onClose: () => void;
}) {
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
				className="absolute inset-0 z-20 cursor-default border-0 bg-black/30"
				onClick={onClose}
			/>
			{/* biome-ignore lint/a11y/useKeyWithClickEvents: links inside already handle the keyboard */}
			<aside
				aria-label="Contents"
				className="absolute inset-y-0 right-0 z-30 flex w-[26rem] max-w-[85%] flex-col gap-4 overflow-y-auto bg-background p-4 shadow-xl"
				onClick={(event) => {
					if ((event.target as HTMLElement).closest("a")) onClose();
				}}
			>
				<div className="flex items-center justify-between">
					<Text weight="semibold">Contents</Text>
					<IconButton label="Close contents" onClick={onClose}>
						<ChevronRightIcon />
					</IconButton>
				</div>
				<div className="flex items-center gap-3">
					<div className="w-12 shrink-0">
						<BookCover title={title} author={author} small />
					</div>
					<div className="grid min-w-0 gap-0.5">
						<span className="truncate font-serif text-lg">{title}</span>
						<Text size="caption" tone="secondary">
							{chapters.length.toLocaleString()} chapters
						</Text>
					</div>
				</div>
				<BookChapters bookId={bookId} chapters={chapters} from={from} />
			</aside>
		</>
	);
}
