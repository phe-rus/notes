import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { ItemGroup } from "@passui/react/item";
import { Text } from "@passui/react/text";
import {
	ALL_NOTES_ID,
	type Artifact,
	isWithin,
} from "@/features/notebooks/notebook";
import { NotebookItem } from "@/features/notebooks/notebook-item";

type Props = {
	artifacts: Artifact[];
	/** The folder to list. "All notes" lists every note. */
	folderId: string;
	className?: string;
};

/** The notes of one folder, and of the folders inside it: the middle pane of the design. */
export function NotebookNoteList({ artifacts, folderId, className }: Props) {
	const byId = new Map(artifacts.map((artifact) => [artifact.id, artifact]));
	const folder = byId.get(folderId);
	const notes = artifacts.filter(
		(artifact) =>
			artifact.kind === "file" &&
			(folderId === ALL_NOTES_ID || isWithin(byId, folderId, artifact.id)),
	);

	return (
		<section aria-label="Notes" className={className}>
			<header className="grid px-4 py-2">
				<Text as="h2" size="title3" weight="semibold">
					{folder?.name ?? "Notes"}
				</Text>
				<Text as="p" size="footnote" tone="secondary">
					{notes.length === 1 ? "1 note" : `${notes.length} notes`}
				</Text>
			</header>
			{notes.length === 0 ? (
				<Empty>
					<EmptyHeader>
						<EmptyTitle>Nothing here yet</EmptyTitle>
						<EmptyDescription>Notes you add show up here.</EmptyDescription>
					</EmptyHeader>
				</Empty>
			) : (
				<ItemGroup>
					{notes.map((note) => (
						<NotebookItem
							key={note.id}
							artifact={note}
							description={
								note.parentId ? byId.get(note.parentId)?.name : undefined
							}
						/>
					))}
				</ItemGroup>
			)}
		</section>
	);
}
