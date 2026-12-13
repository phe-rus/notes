import { Button } from "@passui/react/button";
import { Field, FieldGroup, FieldLabel } from "@passui/react/field";
import { Input } from "@passui/react/input";
import { Select } from "@passui/react/select";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetFooter,
	SheetHeader,
	SheetTitle,
} from "@passui/react/sheet";
import { Text } from "@passui/react/text";
import { Textarea } from "@passui/react/textarea";
import { useState } from "react";
import {
	BOOK_KINDS,
	blankBook,
	LANGUAGES,
	RIGHT_TO_LEFT,
	useSetBook,
} from "@/features/books/book";
import type { Artifact, BookConfig } from "@/features/notebooks/notebook";
import { messageOf } from "@/features/security/status";

const BASES = [
	{ value: "own", label: "My own work" },
	{ value: "publicDomain", label: "Public domain" },
	{ value: "permission", label: "Used with permission" },
];

/** Turns a folder into a book, or edits the book it already is (spec 0009, AC-1). */
export function BookSetup({
	folder,
	onClose,
}: {
	folder: Artifact;
	onClose: () => void;
}) {
	const [book, setBook] = useState<BookConfig>(
		folder.book ?? blankBook(folder.name),
	);
	const save = useSetBook();
	const set = (patch: Partial<BookConfig>) => setBook({ ...book, ...patch });
	const basis = book.originality?.basis ?? "";
	// A language the list does not know (an imported book's) stays selectable as it is.
	const languages = LANGUAGES.some((l) => l.value === book.language)
		? LANGUAGES
		: [
				{ value: book.language, label: book.language || "Not set" },
				...LANGUAGES,
			];

	return (
		<Sheet
			open
			side="right"
			onOpenChange={({ open }) => {
				if (!open && !save.isPending) onClose();
			}}
		>
			<SheetContent className="flex flex-col gap-0 p-0! pt-0! pb-0!">
				<form
					className="flex min-h-0 grow flex-col"
					onSubmit={(e) => {
						e.preventDefault();
						save.mutate(
							{
								id: folder.id,
								book: {
									...book,
									levels: book.levels.map((l) => l.trim()).filter(Boolean),
								},
							},
							{ onSuccess: onClose },
						);
					}}
				>
					<SheetHeader className="shrink-0 px-6 pt-6 pb-4">
						<SheetTitle>
							{folder.book ? "Book details" : "Make this a book"}
						</SheetTitle>
						<SheetDescription>
							Its Manuscript is what gets published, in the order you see it.
							Everything else in the folder stays your own notes.
						</SheetDescription>
					</SheetHeader>

					<div className="min-h-0 grow overflow-y-auto px-6 pb-6">
						<FieldGroup className="gap-5">
							<Field>
								<FieldLabel>Title</FieldLabel>
								<Input
									aria-label="Title"
									required
									maxLength={200}
									value={book.title}
									onChange={(e) => set({ title: e.target.value })}
								/>
							</Field>
							<Field>
								<FieldLabel>Pen name</FieldLabel>
								<Input
									aria-label="Pen name"
									placeholder="The name readers see"
									maxLength={120}
									value={book.penName}
									onChange={(e) => set({ penName: e.target.value })}
								/>
							</Field>
							<Field>
								<FieldLabel>Kind</FieldLabel>
								<Select
									aria-label="Kind of book"
									value={book.kind}
									onValueChange={(kind) => {
										const found = BOOK_KINDS.find((k) => k.value === kind);
										if (found) set({ kind: found.value });
									}}
									items={BOOK_KINDS.map((k) => ({ ...k }))}
								/>
							</Field>
							<Field>
								<FieldLabel>Synopsis</FieldLabel>
								<Textarea
									aria-label="Synopsis"
									placeholder="What is it about?"
									maxLength={5000}
									value={book.synopsis}
									onChange={(e) => set({ synopsis: e.target.value })}
								/>
							</Field>
							<div className="grid grid-cols-2 gap-3">
								<Field>
									<FieldLabel>Language</FieldLabel>
									<Select
										aria-label="Language"
										value={book.language}
										onValueChange={(language) => {
											if (!language) return;
											set({
												language,
												direction: RIGHT_TO_LEFT.has(language) ? "rtl" : "ltr",
											});
										}}
										items={languages}
									/>
								</Field>
								<Field>
									<FieldLabel>Reading direction</FieldLabel>
									<Select
										aria-label="Reading direction"
										value={book.direction}
										onValueChange={(direction) => {
											if (direction === "ltr" || direction === "rtl")
												set({ direction });
										}}
										items={[
											{ value: "ltr", label: "Left to right" },
											{ value: "rtl", label: "Right to left" },
										]}
									/>
								</Field>
							</div>
							<Field>
								<FieldLabel>Where the writing comes from</FieldLabel>
								<Select
									aria-label="Where the writing comes from"
									value={basis}
									placeholder="Choose one"
									onValueChange={(value) => {
										const found = BASES.find((b) => b.value === value);
										if (!found) return;
										set({
											originality: {
												basis: found.value as "own",
												source: book.originality?.source ?? null,
												proofBlobId: book.originality?.proofBlobId ?? null,
											},
										});
									}}
									items={BASES}
								/>
							</Field>
							{basis && basis !== "own" && (
								<Field>
									<FieldLabel>Source</FieldLabel>
									<Input
										aria-label="Source"
										placeholder="Where it is from, or who gave permission"
										value={book.originality?.source ?? ""}
										onChange={(e) =>
											book.originality &&
											set({
												originality: {
													...book.originality,
													source: e.target.value,
												},
											})
										}
									/>
								</Field>
							)}
							<Text size="footnote" tone="secondary">
								Nothing here is checked or published. It is kept with the book.
							</Text>
							{save.error && (
								<Text size="footnote" role="alert" tone="danger">
									{messageOf(save.error)}
								</Text>
							)}
						</FieldGroup>
					</div>

					<SheetFooter className="shrink-0 flex-row items-center justify-between border-t border-separator/50 px-6 py-4">
						{folder.book ? (
							<Button
								type="button"
								variant="ghost"
								className="text-danger!"
								disabled={save.isPending}
								onClick={() =>
									save.mutate(
										{ id: folder.id, book: null },
										{ onSuccess: onClose },
									)
								}
							>
								Stop being a book
							</Button>
						) : (
							<span />
						)}
						<div className="flex gap-2">
							<Button
								type="button"
								variant="ghost"
								disabled={save.isPending}
								onClick={onClose}
							>
								Cancel
							</Button>
							<Button
								type="submit"
								disabled={save.isPending || !book.title.trim()}
							>
								Save
							</Button>
						</div>
					</SheetFooter>
				</form>
			</SheetContent>
		</Sheet>
	);
}
