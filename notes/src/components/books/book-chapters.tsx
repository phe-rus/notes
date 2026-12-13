import { CheckmarkCircleIcon } from "@passui/icons/checkmark-circle";
import { ChevronDownIcon } from "@passui/icons/chevron-down";
import { Text } from "@passui/react/text";
import { Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import type { LibraryChapter as Chapter } from "@/features/books/library";
import { useReadingValue } from "@/features/books/reading-state";

/** A first look, then more on request: a long book is never drawn whole. */
const FIRST = 10;
const MORE = 50;

type Entry = { chapter: Chapter; number: number };
type Group = { id: string; name: string | null; entries: Entry[] };

const day = new Intl.DateTimeFormat(undefined, {
	month: "short",
	day: "numeric",
});

/** Chapters grouped by volume, numbered through the whole book. */
function groupsOf(
	chapters: Chapter[],
	show?: (id: string) => boolean,
): Group[] {
	const groups: Group[] = [];
	chapters.forEach((chapter, index) => {
		if (show && !show(chapter.id)) return;
		const id = chapter.volume?.id ?? "";
		let group = groups.at(-1);
		if (!group || group.id !== id) {
			group = { id, name: chapter.volume?.name ?? null, entries: [] };
			groups.push(group);
		}
		group.entries.push({ chapter, number: index + 1 });
	});
	return groups;
}

/**
 * What a reader sees of a book's chapters. A book with volumes shows each
 * volume as one folded row (its range, how many you have read) so 1,120
 * chapters stay a short list; a book without them shows the first few and
 * grows 50 at a time. The volume you are in starts open.
 */
export function BookChapters({
	bookId,
	chapters,
	from,
	show,
}: {
	bookId: string;
	chapters: Chapter[];
	from?: string;
	/** Which chapters to list; numbers stay those of the whole book. */
	show?: (id: string) => boolean;
}) {
	const state = useReadingValue(bookId);
	const groups = useMemo(() => groupsOf(chapters, show), [chapters, show]);
	const read = useMemo(() => new Set(state?.finished ?? []), [state]);
	const current = state?.position?.chapterId ?? null;
	const volumes = groups.length > 1 || groups[0]?.name != null;

	if (chapters.length === 0)
		return (
			<Text size="footnote" tone="secondary">
				No chapters yet.
			</Text>
		);

	if (!volumes)
		return (
			<Rows
				bookId={bookId}
				from={from}
				entries={groups[0]?.entries ?? []}
				read={read}
				current={current}
			/>
		);

	return (
		<div className="grid">
			{groups.map((group, i) => (
				<Volume
					key={group.id || i}
					bookId={bookId}
					from={from}
					group={group}
					read={read}
					current={current}
					startOpen={
						current
							? group.entries.some((e) => e.chapter.id === current)
							: i === 0
					}
				/>
			))}
		</div>
	);
}

function Volume({
	bookId,
	from,
	group,
	read,
	current,
	startOpen,
}: {
	bookId: string;
	from?: string;
	group: Group;
	read: Set<string>;
	current: string | null;
	startOpen: boolean;
}) {
	const [open, setOpen] = useState(startOpen);
	const first = group.entries[0]?.number ?? 0;
	const last = group.entries.at(-1)?.number ?? 0;
	const done = group.entries.filter((e) => read.has(e.chapter.id)).length;
	return (
		<div className="border-b border-separator">
			<button
				type="button"
				aria-expanded={open}
				onClick={() => setOpen(!open)}
				className="flex w-full items-center gap-3 border-0 bg-transparent px-0 py-3 text-start"
			>
				<span className="grid min-w-0 flex-1 gap-0.5">
					<Text as="span" size="subheadline" weight="semibold" truncate>
						{group.name ?? "Chapters"}
					</Text>
					<Text as="span" size="caption" tone="secondary">
						Chapters {first}–{last}
						{done > 0 ? ` · ${done} read` : ""}
					</Text>
				</span>
				<ChevronDownIcon
					className={`size-4 text-label-tertiary transition-transform ${open ? "rotate-180" : ""}`}
				/>
			</button>
			{open && (
				<Rows
					bookId={bookId}
					from={from}
					entries={group.entries}
					read={read}
					current={current}
				/>
			)}
		</div>
	);
}

function Rows({
	bookId,
	from,
	entries,
	read,
	current,
}: {
	bookId: string;
	from?: string;
	entries: Entry[];
	read: Set<string>;
	current: string | null;
}) {
	// Open far enough to show the chapter you are on.
	const at = entries.findIndex((e) => e.chapter.id === current);
	const [count, setCount] = useState(Math.max(FIRST, at + 1));
	const shown = entries.slice(0, count);
	const left = entries.length - shown.length;
	return (
		<div className="grid pb-2">
			<ol className="m-0 grid list-none p-0">
				{shown.map(({ chapter, number }) => {
					const note = chapter;
					const isCurrent = note.id === current;
					return (
						<li key={note.id} className="[content-visibility:auto]">
							<Link
								to="/books/read/$id"
								params={{ id: bookId }}
								search={{ c: note.id, from }}
								className="grid grid-cols-[2rem_1fr_auto] items-center gap-2 rounded-lg px-1 py-2 no-underline hover:bg-fill"
							>
								<Text as="span" size="caption" tone="secondary">
									{number}
								</Text>
								<span className="grid min-w-0">
									<Text
										as="span"
										size="subheadline"
										weight={isCurrent ? "semibold" : undefined}
										truncate
									>
										{note.title}
									</Text>
									<Text as="span" size="caption" tone="secondary">
										{note.updatedAt ? `${day.format(note.updatedAt)} · ` : ""}
										{note.words > 0
											? `${note.words.toLocaleString()} words`
											: ""}
									</Text>
								</span>
								<span className="flex items-center gap-2">
									{isCurrent && (
										<span className="text-caption font-semibold text-accent-text">
											Reading
										</span>
									)}
									{read.has(note.id) && (
										<CheckmarkCircleIcon className="size-4 text-accent-text" />
									)}
								</span>
							</Link>
						</li>
					);
				})}
			</ol>
			{left > 0 && (
				<button
					type="button"
					onClick={() => setCount(count + MORE)}
					className="w-fit border-0 bg-transparent px-1 py-1.5 text-footnote font-semibold text-accent-text"
				>
					Show {Math.min(MORE, left)} more
					<Text as="span" size="caption" tone="secondary">
						{" "}
						· {left.toLocaleString()} left
					</Text>
				</button>
			)}
		</div>
	);
}
