import { Button } from "@passui/react/button";
import { Switch } from "@passui/react/switch";
import { Text } from "@passui/react/text";
import { useMutation } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Group } from "@/components/books/book-form";
import { FlatChoice } from "@/components/flat-choice";
import { contentsOf, MATTER_KEY } from "@/features/books/book";
import type { Artifact, BookConfig } from "@/features/notebooks/notebook";
import { invokeCommand } from "@/lib/platform";
import { toast } from "@/lib/toast";

const FORMATS = [
	{ value: "epub", label: "EPUB", name: "an EPUB" },
	{ value: "docx", label: "Word", name: "a Word file" },
	{ value: "md", label: "Markdown", name: "a Markdown file" },
	{ value: "txt", label: "Text", name: "a plain text file" },
] as const;
/** Pages that open the book, then pages that close it, in the order a printed book keeps them. */
const BEFORE = ["copyright", "dedication", "epigraph", "foreword", "front"];
const AFTER = ["acknowledgments", "aboutAuthor", "alsoBy", "back"];
type Format = (typeof FORMATS)[number]["value"];

/**
 * Export the book to a file you keep: the Ready chapters by default, in reading order, with any
 * Draft chapter one switch away. The file is plain, not sealed, and the card says so.
 */
export function BookExport({
	folder,
	artifacts,
}: {
	folder: Artifact;
	artifacts: Artifact[];
}) {
	const config = folder.book as BookConfig;
	const { chapters } = useMemo(
		() => contentsOf(artifacts, folder),
		[artifacts, folder],
	);
	const [format, setFormat] = useState<Format>("epub");
	/** Chapters the person turned on or off against the default of "every Ready chapter". */
	const [flipped, setFlipped] = useState<Set<string>>(new Set());
	const chosen = chapters.filter((c) => c.ready !== flipped.has(c.note.id));
	const [withMatter, setWithMatter] = useState(true);
	const matter = artifacts.filter(
		(a) =>
			a.parentId === folder.id &&
			a.kind === "file" &&
			!a.sensitive &&
			typeof a.props[MATTER_KEY] === "string",
	);
	const slotOf = (a: Artifact) => String(a.props[MATTER_KEY]);
	const pages = (slots: string[]) =>
		slots.flatMap((slot) => matter.filter((a) => slotOf(a) === slot));
	const opening = withMatter ? pages(BEFORE) : [];
	const closing = withMatter ? pages(AFTER) : [];
	const ids = [
		...opening.map((a) => a.id),
		...chosen.map((c) => c.note.id),
		...closing.map((a) => a.id),
	];
	const kind = FORMATS.find((f) => f.value === format) ?? FORMATS[0];

	const run = useMutation({
		mutationFn: async () => {
			const path = await invokeCommand<string | null>("choose_export_path", {
				args: {
					name: config.title || folder.name,
					extension: format,
					label: kind.label,
				},
			});
			if (!path) return null;
			await invokeCommand("export_book", {
				args: {
					bookId: folder.id,
					ids,
					format,
					path,
				},
			});
			return path;
		},
		onSuccess: (path) => {
			if (path) toast.success("Book exported", { description: path });
		},
		onError: (error) =>
			toast.error("Couldn’t export the book", {
				description: error instanceof Error ? error.message : String(error),
			}),
	});

	return (
		<div className="grid gap-2">
			<Text size="footnote" tone="secondary" className="px-1">
				Export to a file
			</Text>
			<Group>
				<div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
					<Text size="subheadline">File type</Text>
					<FlatChoice
						label="File type"
						value={format}
						onChange={setFormat}
						options={FORMATS.map((f) => ({ value: f.value, label: f.label }))}
					/>
				</div>
				{matter.length > 0 && (
					<div className="flex items-center justify-between gap-3 px-4 py-2.5">
						<Text size="subheadline">
							Front and back pages ({matter.length})
						</Text>
						<Switch
							size="sm"
							checked={withMatter}
							aria-label="Include the front and back pages"
							onCheckedChange={setWithMatter}
						/>
					</div>
				)}
				{chapters.length === 0 ? (
					<Text size="subheadline" tone="secondary" className="px-4 py-3">
						Nothing to export yet. Add notes to the Manuscript.
					</Text>
				) : (
					chapters.map((c) => (
						<div
							key={c.note.id}
							className="flex items-center justify-between gap-3 px-4 py-2.5"
						>
							<Text
								size="subheadline"
								className="min-w-0 truncate"
								tone={chosen.includes(c) ? undefined : "secondary"}
							>
								{c.note.name}
							</Text>
							<div className="flex shrink-0 items-center gap-3">
								{!c.ready && (
									<Text size="footnote" tone="secondary">
										Draft
									</Text>
								)}
								<Switch
									size="sm"
									checked={chosen.includes(c)}
									aria-label={`Include ${c.note.name}`}
									onCheckedChange={() =>
										setFlipped((set) => {
											const next = new Set(set);
											if (!next.delete(c.note.id)) next.add(c.note.id);
											return next;
										})
									}
								/>
							</div>
						</div>
					))
				)}
			</Group>
			<Button
				type="button"
				variant="secondary"
				className="h-10 w-full rounded-full"
				disabled={ids.length === 0 || run.isPending}
				onClick={() => run.mutate()}
			>
				{run.isPending
					? "Exporting…"
					: `Export ${ids.length} ${ids.length === 1 ? "note" : "notes"} as ${kind.name}`}
			</Button>
			<Text size="footnote" tone="secondary" className="px-1">
				The file is plain, not sealed: anyone who has it can read it. Notes
				marked Sensitive are never included. The cover goes into an EPUB only.
				PDF is not offered yet.
			</Text>
		</div>
	);
}
