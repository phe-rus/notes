import { EditIcon } from "@passui/icons/edit";
import { GridIcon } from "@passui/icons/grid";
import { ListIcon } from "@passui/icons/list";
import { Button } from "@passui/react/button";
import { cn } from "@passui/react/cn";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { Text } from "@passui/react/text";
import { ToggleGroup, ToggleGroupItem } from "@passui/react/toggle-group";
import { useSelector } from "@tanstack/react-store";
import {
	ALL_NOTES_ID,
	type Artifact,
	isWithin,
} from "@/features/notebooks/notebook";
import { NotebookNoteCard } from "@/features/notebooks/notebook-note-card";
import { NotebookNoteRow } from "@/features/notebooks/notebook-note-row";
import { type View, viewAtom } from "@/features/notebooks/view";
import { type AgeGroup, ageGroup } from "@/lib/format-age";

const SECTIONS: { id: AgeGroup; title: string }[] = [
	{ id: "today", title: "Today" },
	{ id: "week", title: "Previous 7 days" },
	{ id: "older", title: "Older" },
];

type Props = {
	artifacts: Artifact[];
	/** The folder to list. "All notes" lists every note. */
	folderId: string;
	className?: string;
	/** Lay the notes out as a gallery across the whole page. */
	gallery?: boolean;
	/** Makes a note in the folder being listed. */
	onCreate: () => void;
};

/** The notes of one folder, and of the folders inside it, newest first in date sections: the middle pane of the design. */
export function NotebookNoteList({
	artifacts,
	folderId,
	className,
	gallery = false,
	onCreate,
}: Props) {
	const byId = new Map(artifacts.map((artifact) => [artifact.id, artifact]));
	const view = useSelector(viewAtom);
	const now = Date.now();
	const notes = artifacts
		.filter(
			(artifact) =>
				artifact.kind === "file" &&
				(folderId === ALL_NOTES_ID || isWithin(byId, folderId, artifact.id)),
		)
		.sort((a, b) => b.updatedAt - a.updatedAt);

	return (
		<section aria-label="Notes" className={className}>
			<header className="flex h-16 items-center justify-between ps-4 pe-3">
				<div className="grid">
					<Text as="h2" size="headline" weight="semibold">
						{byId.get(folderId)?.name ?? "Notes"}
					</Text>
					<Text as="p" size="footnote" tone="secondary">
						{notes.length === 1 ? "1 note" : `${notes.length} notes`}
					</Text>
				</div>
				<div className="flex items-center gap-1">
					<ToggleGroup
						aria-label="View"
						size="sm"
						value={[view]}
						onValueChange={([next]) => next && viewAtom.set(next as View)}
						className="gap-0! bg-fill! bg-none! p-0.5! shadow-none! backdrop-filter-none! [&_[data-slot=toggle-group-indicator]]:bg-elevated! [&_[data-slot=toggle-group-indicator]]:bg-none! [&_[data-slot=toggle-group-indicator]]:shadow-none!"
					>
						<ToggleGroupItem
							value="list"
							aria-label="List"
							className="h-6! min-w-7! px-0!"
						>
							<ListIcon className="size-3.5" />
						</ToggleGroupItem>
						<ToggleGroupItem
							value="gallery"
							aria-label="Gallery"
							className="h-6! min-w-7! px-0!"
						>
							<GridIcon className="size-3.5" />
						</ToggleGroupItem>
					</ToggleGroup>
					<Button
						variant="secondary"
						size="icon-xs"
						aria-label="New note"
						className="size-7! rounded-full bg-accent-soft! text-accent-text!"
						onClick={onCreate}
					>
						<EditIcon className="size-3.5" />
					</Button>
				</div>
			</header>

			{notes.length === 0 && (
				<Empty>
					<EmptyHeader>
						<EmptyTitle>Nothing here yet</EmptyTitle>
						<EmptyDescription>Notes you add show up here.</EmptyDescription>
					</EmptyHeader>
				</Empty>
			)}

			{SECTIONS.map(({ id, title }) => {
				const inSection = notes.filter(
					(note) => ageGroup(note.updatedAt, now) === id,
				);
				if (inSection.length === 0) return null;

				return (
					<section
						key={id}
						className={cn(
							"grid grid-cols-[minmax(0,1fr)] pb-3",
							gallery ? "gap-3.5 px-6" : "gap-0.5 px-1",
						)}
					>
						<Text
							as="h3"
							size={gallery ? "title2" : "headline"}
							weight="bold"
							className={gallery ? "mt-2" : "mt-1 mb-1.5 px-3"}
						>
							{title}
						</Text>
						<div
							className={
								gallery
									? "grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-x-5 gap-y-6"
									: "grid grid-cols-[minmax(0,1fr)] gap-0.5"
							}
						>
							{inSection.map((note) => {
								const where = note.parentId
									? byId.get(note.parentId)?.name
									: undefined;
								return gallery ? (
									<NotebookNoteCard
										key={note.id}
										artifact={note}
										where={where}
									/>
								) : (
									<NotebookNoteRow
										key={note.id}
										artifact={note}
										where={where}
									/>
								);
							})}
						</div>
					</section>
				);
			})}
		</section>
	);
}
