import { Button } from "@passui/react/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@passui/react/dialog";
import { Input } from "@passui/react/input";
import { Select } from "@passui/react/select";
import { Text } from "@passui/react/text";
import { Textarea } from "@passui/react/textarea";
import { useState } from "react";
import type { Artifact, BookConfig } from "@/features/notebooks/notebook";
import { messageOf } from "@/features/security/status";
import { BOOK_KINDS, useSetBook } from "./book";

const BASES = [
	{ value: "own", label: "My own work" },
	{ value: "publicDomain", label: "Public domain" },
	{ value: "permission", label: "Used with permission" },
];

const blank = (name: string): BookConfig => ({
	title: name,
	penName: "",
	kind: "novel",
	synopsis: "",
	language: typeof navigator === "undefined" ? "" : navigator.language,
	coverBlobId: null,
	levels: [],
	direction: "ltr",
	originality: null,
	credits: [],
	sourceBlobId: null,
	sourceFormat: null,
	imported: false,
});

/** Turns a folder into a book, or edits the book it already is (spec 0009, AC-1). */
export function BookSetup({
	folder,
	onClose,
}: {
	folder: Artifact;
	onClose: () => void;
}) {
	const [book, setBook] = useState<BookConfig>(
		folder.book ?? blank(folder.name),
	);
	const save = useSetBook();
	const set = (patch: Partial<BookConfig>) => setBook({ ...book, ...patch });
	const basis = book.originality?.basis ?? "";

	return (
		<Dialog
			open
			onOpenChange={({ open }) => {
				if (!open && !save.isPending) onClose();
			}}
		>
			<DialogContent className="max-h-[80vh] overflow-y-auto">
				<DialogHeader>
					<DialogTitle>
						{folder.book ? "Book details" : "Make this a book"}
					</DialogTitle>
					<DialogDescription>
						The notes in this folder become its chapters, in the order you see
						them. They stay ordinary notes.
					</DialogDescription>
				</DialogHeader>
				<form
					className="grid gap-3"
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
					<Input
						aria-label="Title"
						placeholder="Title"
						required
						maxLength={200}
						value={book.title}
						onChange={(e) => set({ title: e.target.value })}
					/>
					<Input
						aria-label="Pen name"
						placeholder="Pen name"
						maxLength={120}
						value={book.penName}
						onChange={(e) => set({ penName: e.target.value })}
					/>
					<Select
						aria-label="Kind of book"
						value={book.kind}
						onValueChange={(kind) => {
							const found = BOOK_KINDS.find((k) => k.value === kind);
							if (found) set({ kind: found.value });
						}}
						items={BOOK_KINDS.map((k) => ({ ...k }))}
					/>
					<Textarea
						aria-label="Synopsis"
						placeholder="What is it about?"
						maxLength={5000}
						value={book.synopsis}
						onChange={(e) => set({ synopsis: e.target.value })}
					/>
					<div className="grid grid-cols-2 gap-2">
						<Input
							aria-label="Language"
							placeholder="Language, such as en"
							value={book.language}
							onChange={(e) => set({ language: e.target.value })}
						/>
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
					</div>
					<Input
						aria-label="Level names"
						placeholder="Level names, such as Volume, Chapter"
						value={book.levels.join(", ")}
						onChange={(e) => set({ levels: e.target.value.split(",") })}
					/>
					<Select
						aria-label="Where the writing comes from"
						value={basis}
						placeholder="Where does the writing come from?"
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
					{basis && basis !== "own" && (
						<Input
							aria-label="Source"
							placeholder="Source or who gave permission"
							value={book.originality?.source ?? ""}
							onChange={(e) =>
								book.originality &&
								set({
									originality: { ...book.originality, source: e.target.value },
								})
							}
						/>
					)}
					<Text size="footnote" className="text-muted-foreground">
						Nothing here is checked or published. It is kept with the book.
					</Text>
					{save.error && (
						<Text size="footnote" role="alert" className="text-destructive">
							{messageOf(save.error)}
						</Text>
					)}
					<div className="flex justify-end gap-2">
						{folder.book && (
							<Button
								type="button"
								variant="ghost"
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
						)}
						<Button
							type="submit"
							disabled={save.isPending || !book.title.trim()}
						>
							Save
						</Button>
					</div>
				</form>
			</DialogContent>
		</Dialog>
	);
}
