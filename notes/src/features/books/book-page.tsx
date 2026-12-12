import { CheckmarkCircleIcon } from "@passui/icons/checkmark-circle";
import { CloseIcon } from "@passui/icons/close";
import { PlusIcon } from "@passui/icons/plus";
import { Button } from "@passui/react/button";
import { cn } from "@passui/react/cn";
import { Input } from "@passui/react/input";
import { Select } from "@passui/react/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@passui/react/tabs";
import { Text } from "@passui/react/text";
import { Textarea } from "@passui/react/textarea";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Artifact, BookConfig } from "@/features/notebooks/notebook";
import {
	BOOK_KINDS,
	contentsOf,
	LANGUAGES,
	RIGHT_TO_LEFT,
	useSetBook,
} from "./book";
import { BookCover } from "./book-cover";
import { BookExport } from "./book-export";
import { BARE, BARE_SELECT, CoverPicker, Group, Row } from "./book-form";
import { Manuscript, UNITS } from "./book-manuscript";
import { BookMatter } from "./book-matter";
import { BookPreview } from "./book-preview";

const GENRES = [
	"Fantasy",
	"Science fiction",
	"Romance",
	"Mystery",
	"Thriller",
	"Horror",
	"Historical",
	"Literary",
	"Adventure",
	"Comedy",
	"Drama",
	"Slice of life",
	"Young adult",
];
const WARNINGS = [
	"Graphic violence",
	"Gore",
	"Strong language",
	"Sexual content",
	"Sensitive themes",
];

/** Saves the book's details a moment after the last change, and once more on leaving the page. */
function useBookDraft(folder: Artifact) {
	const save = useSetBook();
	const [draft, setDraft] = useState<BookConfig>(folder.book as BookConfig);
	const latest = useRef(draft);
	const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
	const dirty = useRef(false);
	const live = useRef(folder);
	live.current = folder;
	const push = () => {
		clearTimeout(timer.current);
		if (!dirty.current || !latest.current.title.trim()) return;
		dirty.current = false;
		// The cover and numbering are set elsewhere on the page; never overwrite them with an old copy.
		const fresh = live.current.book;
		save.mutate({
			id: folder.id,
			book: {
				...latest.current,
				coverBlobId: fresh?.coverBlobId ?? null,
				numbered: fresh?.numbered ?? false,
			},
		});
	};
	const pushRef = useRef(push);
	pushRef.current = push;
	useEffect(() => () => pushRef.current(), []);
	return {
		book: draft,
		saving: save.isPending,
		error: save.error,
		change(patch: Partial<BookConfig>) {
			latest.current = { ...latest.current, ...patch };
			dirty.current = true;
			setDraft(latest.current);
			clearTimeout(timer.current);
			timer.current = setTimeout(() => pushRef.current(), 700);
		},
	};
}

/** A short list of words the author picks or types: genres, tags, warnings. */
function Chips({
	label,
	values,
	onChange,
	suggestions = [],
	placeholder,
}: {
	label: string;
	values: string[];
	onChange: (next: string[]) => void;
	suggestions?: string[];
	placeholder: string;
}) {
	const [text, setText] = useState("");
	const [more, setMore] = useState(false);
	const add = (word: string) => {
		const clean = word.trim();
		if (!clean || values.some((v) => v.toLowerCase() === clean.toLowerCase()))
			return;
		onChange([...values, clean]);
	};
	const rest = suggestions.filter(
		(s) => !values.some((v) => v.toLowerCase() === s.toLowerCase()),
	);
	return (
		<Row label={label} stack>
			<div className="grid gap-2.5">
				<div className="flex flex-wrap items-center gap-1.5">
					{values.map((value) => (
						<Button
							key={value}
							type="button"
							variant="secondary"
							size="xs"
							className="rounded-full font-normal!"
							aria-label={`Remove ${value}`}
							onClick={() => onChange(values.filter((v) => v !== value))}
						>
							{value}
							<CloseIcon className="size-3 opacity-60" />
						</Button>
					))}
					<Input
						aria-label={label}
						placeholder={values.length ? "Add another" : placeholder}
						value={text}
						maxLength={60}
						className={cn(BARE, "h-7! w-auto! min-w-32 flex-1")}
						onChange={(e) => setText(e.target.value)}
						onKeyDown={(e) => {
							if (e.key === "Enter" || e.key === ",") {
								e.preventDefault();
								add(text);
								setText("");
							}
						}}
						onBlur={() => {
							add(text);
							setText("");
						}}
					/>
				</div>
				{rest.length > 0 && (
					<div className="flex flex-wrap gap-1.5">
						{(more ? rest : rest.slice(0, 6)).map((word) => (
							<Button
								key={word}
								type="button"
								variant="ghost"
								size="xs"
								className="rounded-full border border-separator font-normal! text-label-secondary"
								onClick={() => add(word)}
							>
								<PlusIcon className="size-3" />
								{word}
							</Button>
						))}
						{!more && rest.length > 6 && (
							<Button
								type="button"
								variant="ghost"
								size="xs"
								className="rounded-full font-normal! text-label-tertiary"
								onClick={() => setMore(true)}
							>
								{rest.length - 6} more
							</Button>
						)}
					</div>
				)}
			</div>
		</Row>
	);
}

type Draft = ReturnType<typeof useBookDraft>;

function Overview({ draft }: { draft: Draft }) {
	const { book, change, saving, error } = draft;
	const languages = LANGUAGES.some((l) => l.value === book.language)
		? LANGUAGES
		: [
				{ value: book.language, label: book.language || "Not set" },
				...LANGUAGES,
			];
	return (
		<div className="grid max-w-xl gap-5">
			<Group>
				<Row label="Title">
					<Input
						aria-label="Title"
						required
						maxLength={200}
						value={book.title}
						className={cn(BARE, "text-end")}
						onChange={(e) => change({ title: e.target.value })}
					/>
				</Row>
				<Row label="Subtitle">
					<Input
						aria-label="Subtitle"
						placeholder="Optional"
						maxLength={200}
						value={book.subtitle}
						className={cn(BARE, "text-end")}
						onChange={(e) => change({ subtitle: e.target.value })}
					/>
				</Row>
				<Row label="Series">
					<div className="flex min-w-0 grow items-center justify-end gap-2">
						<Input
							aria-label="Series"
							placeholder="None"
							maxLength={200}
							value={book.series}
							className={cn(BARE, "text-end")}
							onChange={(e) => change({ series: e.target.value })}
						/>
						{book.series && (
							<Input
								aria-label="Place in the series"
								placeholder="No."
								inputMode="numeric"
								value={book.seriesNumber ?? ""}
								className={cn(BARE, "w-10 shrink-0 text-end")}
								onChange={(e) => {
									const n = Number.parseInt(
										e.target.value.replace(/\D/g, ""),
										10,
									);
									change({ seriesNumber: Number.isFinite(n) ? n : null });
								}}
							/>
						)}
					</div>
				</Row>
			</Group>
			<Group>
				<Row label="Synopsis" stack>
					<Textarea
						aria-label="Synopsis"
						placeholder="What is it about?"
						maxLength={5000}
						value={book.synopsis}
						className={cn(
							BARE,
							"min-h-0! h-auto! w-full pt-0! pb-0! leading-relaxed",
						)}
						onChange={(e) => change({ synopsis: e.target.value })}
					/>
				</Row>
			</Group>
			<Group>
				<Row label="Kind">
					<Select
						aria-label="Kind of book"
						value={book.kind}
						className={BARE_SELECT}
						onValueChange={(kind) => {
							const found = BOOK_KINDS.find((k) => k.value === kind);
							if (found) change({ kind: found.value });
						}}
						items={BOOK_KINDS.map((k) => ({ ...k }))}
					/>
				</Row>
				<Row label="Language">
					<Select
						aria-label="Language"
						value={book.language}
						className={BARE_SELECT}
						onValueChange={(language) => {
							if (!language) return;
							change({
								language,
								direction: RIGHT_TO_LEFT.has(language) ? "rtl" : "ltr",
							});
						}}
						items={languages}
					/>
				</Row>
				<Row label="Reading direction">
					<Select
						aria-label="Reading direction"
						value={book.direction}
						className={BARE_SELECT}
						onValueChange={(direction) => {
							if (direction === "ltr" || direction === "rtl")
								change({ direction });
						}}
						items={[
							{ value: "ltr", label: "Left to right" },
							{ value: "rtl", label: "Right to left" },
						]}
					/>
				</Row>
			</Group>
			<Group>
				<Chips
					label="Genres"
					values={book.genres}
					onChange={(genres) => change({ genres })}
					suggestions={GENRES}
					placeholder="Add a genre"
				/>
				<Chips
					label="Tags"
					values={book.tags}
					onChange={(tags) => change({ tags })}
					placeholder="Add a tag, such as time travel"
				/>
				<Chips
					label="Content warnings"
					values={book.warnings}
					onChange={(warnings) => change({ warnings })}
					suggestions={WARNINGS}
					placeholder="Add a warning"
				/>
			</Group>
			<Text size="footnote" tone="secondary" className="px-1">
				{saving
					? "Saving…"
					: "Saved as you type. Nothing here is checked or published."}
			</Text>
			{error && (
				<Text size="footnote" role="alert" tone="danger" className="px-1">
					The details could not be saved. Check the title and the lists.
				</Text>
			)}
		</div>
	);
}

const BASES = [
	{ value: "own", label: "My own work" },
	{ value: "publicDomain", label: "Public domain" },
	{ value: "permission", label: "Used with permission" },
];
const FREE = [3, 5, 10, 20, 50].map((n) => ({
	value: String(n),
	label: `The first ${n}${n === 3 ? " (the least)" : ""}`,
}));

/** One line of the readiness list: done, or what is still to do. */
function Check({
	done,
	label,
	hint,
}: {
	done: boolean;
	label: string;
	hint: string;
}) {
	return (
		<div className="flex min-h-11 items-center gap-3 px-4 py-2">
			{done ? (
				<CheckmarkCircleIcon className="size-5 shrink-0 text-accent-text" />
			) : (
				<span
					aria-hidden
					className="size-5 shrink-0 rounded-full border-[1.5px] border-label-quaternary"
				/>
			)}
			<span className="grow text-subheadline">{label}</span>
			<span className="text-footnote text-label-tertiary">
				{done ? "Done" : hint}
			</span>
		</div>
	);
}

/**
 * How the book will reach readers, and what is still missing before it can. Nothing is sent
 * anywhere yet: publishing needs an account and is not open, so the button says so.
 */
function Publishing({
	draft,
	ready,
	total,
}: {
	draft: Draft;
	ready: number;
	total: number;
}) {
	const { book, change } = draft;
	const [credit, setCredit] = useState("");
	const basis = book.originality?.basis ?? "";
	const serial = book.releaseMode === "serial";
	const sourced =
		basis !== "" && (basis === "own" || Boolean(book.originality?.source));
	const readyEnough = serial ? ready >= 1 : total > 0 && ready === total;
	const checks = [
		{ done: book.title.trim() !== "", label: "A title", hint: "Add one" },
		{
			done: book.synopsis.trim() !== "",
			label: "A synopsis",
			hint: "Add it in Overview",
		},
		{
			done: Boolean(book.coverBlobId),
			label: "A cover",
			hint: "A plain one is used",
		},
		{
			done: readyEnough,
			label: serial
				? `At least one note marked Ready (${ready} of ${total})`
				: `Every note marked Ready (${ready} of ${total})`,
			hint: "Mark them in Manuscript",
		},
		{
			done: sourced,
			label: "Where the writing comes from",
			hint: basis ? "Name the source" : "Choose below",
		},
	];
	const open = checks.every((c) => c.done || c.label === "A cover");
	return (
		<div className="grid max-w-xl gap-5">
			<Group>
				{checks.map((c) => (
					<Check key={c.label} {...c} />
				))}
			</Group>

			<Group>
				<Row label="Release">
					<Select
						aria-label="How the book is released"
						value={book.releaseMode}
						className={BARE_SELECT}
						onValueChange={(mode) => {
							if (mode === "serial" || mode === "all")
								change({ releaseMode: mode });
						}}
						items={[
							{ value: "serial", label: "A note at a time" },
							{ value: "all", label: "All at once when finished" },
						]}
					/>
				</Row>
				{serial && (
					<Row label="New notes appear">
						<Select
							aria-label="How often new notes appear"
							value={book.releaseCadence}
							className={BARE_SELECT}
							onValueChange={(cadence) => {
								if (
									cadence === "ready" ||
									cadence === "daily" ||
									cadence === "weekly"
								)
									change({ releaseCadence: cadence });
							}}
							items={[
								{ value: "ready", label: "When I mark one Ready" },
								{ value: "daily", label: "One a day" },
								{ value: "weekly", label: "One a week" },
							]}
						/>
					</Row>
				)}
				<Row label="Free to read">
					<Select
						aria-label="How many are free to read"
						value={String(book.freeCount)}
						className={BARE_SELECT}
						onValueChange={(n) => n && change({ freeCount: Number(n) })}
						items={
							FREE.some((f) => f.value === String(book.freeCount))
								? FREE
								: [
										{
											value: String(book.freeCount),
											label: `The first ${book.freeCount}`,
										},
										...FREE,
									]
						}
					/>
				</Row>
				<Row label="Support link">
					<Input
						aria-label="Support link"
						placeholder="https://… (optional)"
						maxLength={300}
						value={book.supportLink}
						className={cn(BARE, "text-end")}
						onChange={(e) => change({ supportLink: e.target.value.trim() })}
					/>
				</Row>
			</Group>

			<Group>
				<Row label="The writing is">
					<Select
						aria-label="Where the writing comes from"
						value={basis}
						placeholder="Choose one"
						className={BARE_SELECT}
						onValueChange={(value) => {
							const found = BASES.find((b) => b.value === value);
							if (!found) return;
							change({
								originality: {
									basis: found.value as "own",
									source: book.originality?.source ?? null,
									proofBlobId: book.originality?.proofBlobId ?? null,
								},
							});
						}}
						items={BASES}
					/>
				</Row>
				{basis && basis !== "own" && (
					<Row label="Source">
						<Input
							aria-label="Source"
							placeholder="Where it is from, or who allowed it"
							value={book.originality?.source ?? ""}
							className={cn(BARE, "text-end")}
							onChange={(e) =>
								book.originality &&
								change({
									originality: { ...book.originality, source: e.target.value },
								})
							}
						/>
					</Row>
				)}
				<Row label="Credits" stack>
					<div className="grid gap-1">
						{book.credits.map((c, i) => (
							<div
								key={`${i}-${c.text}`}
								className="flex items-center justify-between gap-2"
							>
								<span className="min-w-0 truncate text-subheadline text-label-secondary">
									{c.text}
								</span>
								<Button
									type="button"
									variant="ghost"
									size="icon-xs"
									className="rounded-full"
									aria-label={`Remove credit ${c.text}`}
									onClick={() =>
										change({ credits: book.credits.filter((_, n) => n !== i) })
									}
								>
									<CloseIcon className="size-3.5" />
								</Button>
							</div>
						))}
						<Input
							aria-label="Add a credit"
							placeholder="Who made an image or other work used here"
							maxLength={300}
							value={credit}
							className={BARE}
							onChange={(e) => setCredit(e.target.value)}
							onKeyDown={(e) => {
								if (e.key === "Enter" && credit.trim()) {
									e.preventDefault();
									change({
										credits: [
											...book.credits,
											{ blobId: null, text: credit.trim() },
										],
									});
									setCredit("");
								}
							}}
						/>
					</div>
				</Row>
			</Group>

			<div className="grid gap-2">
				<Button
					type="button"
					disabled
					className="h-10 w-full rounded-full"
					title="Publishing opens with accounts"
				>
					Publish
				</Button>
				<Text size="footnote" tone="secondary" className="px-1">
					{book.imported
						? "An imported book can be read and listened to, but never published."
						: open
							? "Publishing needs an account and is not open yet. This plan is saved with the book."
							: "Finish the list above first. Publishing also needs an account, and is not open yet."}
				</Text>
			</div>
		</div>
	);
}

/** A folder that is a book: its own page, with the book's details and its chapters. */
export function BookPage({
	folder,
	artifacts,
}: {
	folder: Artifact;
	artifacts: Artifact[];
}) {
	const { chapters, words } = useMemo(
		() => contentsOf(artifacts, folder),
		[artifacts, folder],
	);
	const setBook = useSetBook();
	const draft = useBookDraft(folder);
	const config = folder.book as BookConfig;
	const kind = BOOK_KINDS.find((k) => k.value === config.kind)?.label;
	const ready = chapters.filter((c) => c.ready).length;
	const unit = UNITS[config.kind] ?? UNITS.novel;
	return (
		<div className="min-h-0 grow overflow-y-auto px-8 pt-12 pb-12">
			<div className="mx-auto grid max-w-3xl gap-7">
				<div className="flex items-center gap-5">
					<CoverPicker
						label="Change the cover"
						hasImage={Boolean(config.coverBlobId)}
						onPick={(coverBlobId) =>
							setBook.mutate({
								id: folder.id,
								book: { ...config, coverBlobId },
							})
						}
						onClear={() =>
							setBook.mutate({
								id: folder.id,
								book: { ...config, coverBlobId: null },
							})
						}
					>
						<BookCover
							title={config.title || folder.name}
							author={config.penName || undefined}
							imageId={config.coverBlobId}
							className="w-20 shrink-0"
						/>
					</CoverPicker>
					<div className="grid min-w-0 gap-1 pb-1">
						<h1 className="m-0 truncate font-serif text-2xl leading-tight font-medium">
							{config.title || folder.name}
						</h1>
						{config.subtitle && (
							<Text size="subheadline" tone="secondary" truncate>
								{config.subtitle}
							</Text>
						)}
						<Text size="footnote" tone="secondary">
							{[
								kind,
								`${chapters.length.toLocaleString()} ${chapters.length === 1 ? unit[0] : unit[1]}, ${ready} ready`,
								`${words.toLocaleString()} words`,
							].join(" · ")}
						</Text>
					</div>
				</div>
				<Tabs defaultValue="overview" variant="line">
					<TabsList>
						<TabsTrigger value="overview">Overview</TabsTrigger>
						<TabsTrigger value="manuscript">Manuscript</TabsTrigger>
						<TabsTrigger value="matter">Front and back</TabsTrigger>
						<TabsTrigger value="publishing">Publishing</TabsTrigger>
						<TabsTrigger value="preview">Preview</TabsTrigger>
					</TabsList>
					<TabsContent value="overview" className="pt-6">
						<Overview draft={draft} />
					</TabsContent>
					<TabsContent value="matter" className="pt-6">
						<BookMatter folder={folder} artifacts={artifacts} />
					</TabsContent>
					<TabsContent value="publishing" className="pt-6">
						<div className="grid max-w-2xl gap-6">
							<BookExport folder={folder} artifacts={artifacts} />
							<Publishing draft={draft} ready={ready} total={chapters.length} />
						</div>
					</TabsContent>
					<TabsContent value="preview" className="pt-6">
						<BookPreview
							folder={folder}
							artifacts={artifacts}
							book={draft.book}
						/>
					</TabsContent>
					<TabsContent value="manuscript" className="pt-6">
						<Manuscript folder={folder} artifacts={artifacts} />
					</TabsContent>
				</Tabs>
			</div>
		</div>
	);
}
