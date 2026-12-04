import { GridIcon } from "@passui/icons/grid";
import { ListIcon } from "@passui/icons/list";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { SegmentedControl } from "@passui/react/segmented-control";
import { Text } from "@passui/react/text";
import {
	ALL_NOTES_ID,
	type Artifact,
	isWithin,
} from "@/features/notebooks/notebook";
import { NotebookNoteRow } from "@/features/notebooks/notebook-note-row";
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
};

/** The notes of one folder, and of the folders inside it, newest first in date sections: the middle pane of the design. */
export function NotebookNoteList({ artifacts, folderId, className }: Props) {
	const byId = new Map(artifacts.map((artifact) => [artifact.id, artifact]));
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
				<SegmentedControl
					aria-label="View"
					value="list"
					options={[
						{
							value: "list",
							label: <ListIcon className="size-4" aria-label="List" />,
						},
						{
							value: "gallery",
							label: <GridIcon className="size-4" aria-label="Gallery" />,
							disabled: true,
						},
					]}
				/>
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
					<section key={id} className="grid gap-0.5 px-1 pb-3">
						<Text
							as="h3"
							size="headline"
							weight="bold"
							className="mt-1 mb-1.5 px-3"
						>
							{title}
						</Text>
						{inSection.map((note) => (
							<NotebookNoteRow
								key={note.id}
								artifact={note}
								where={
									note.parentId ? byId.get(note.parentId)?.name : undefined
								}
							/>
						))}
					</section>
				);
			})}
		</section>
	);
}
