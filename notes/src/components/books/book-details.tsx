import { CloseIcon } from "@passui/icons/close";
import { PlusIcon } from "@passui/icons/plus";
import { Button } from "@passui/react/button";
import { cn } from "@passui/react/cn";
import { Input } from "@passui/react/input";
import { Select } from "@passui/react/select";
import { Text } from "@passui/react/text";
import { Textarea } from "@passui/react/textarea";
import { useState } from "react";
import { BARE, BARE_SELECT, Group, Row } from "@/components/books/book-form";
import { BOOK_KINDS, LANGUAGES, RIGHT_TO_LEFT } from "@/features/books/book";
import type { BookDraft } from "@/features/books/book-draft";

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

type Draft = BookDraft;

export function BookOverview({ draft }: { draft: Draft }) {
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
