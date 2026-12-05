import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { Text } from "@passui/react/text";
import { type Artifact, notesIn } from "@/features/notebooks/notebook";
import { NotebookNoteCard } from "@/features/notebooks/notebook-note-card";
import { type AgeGroup, ageGroup } from "@/lib/format-age";

const SECTIONS: { id: AgeGroup; title: string }[] = [
	{ id: "today", title: "Today" },
	{ id: "week", title: "Previous 7 days" },
	{ id: "older", title: "Older" },
];

type Props = {
	artifacts: Artifact[];
	/** The folder to show. "All notes" shows every note. */
	folderId: string;
};

/** The notes of one folder, and of the folders inside it, as a gallery in date sections: the page you land on. */
export function NotebookNoteList({ artifacts, folderId }: Props) {
	const byId = new Map(artifacts.map((artifact) => [artifact.id, artifact]));
	const now = Date.now();
	const notes = notesIn(artifacts, folderId);

	if (notes.length === 0) {
		return (
			<Empty>
				<EmptyHeader>
					<EmptyTitle>Nothing here yet</EmptyTitle>
					<EmptyDescription>Notes you add show up here.</EmptyDescription>
				</EmptyHeader>
			</Empty>
		);
	}

	return (
		<div className="px-5 pb-10 md:px-6">
			{SECTIONS.map(({ id, title }) => {
				const inSection = notes.filter(
					(note) => ageGroup(note.updatedAt, now) === id,
				);
				if (inSection.length === 0) return null;

				return (
					<section key={id} className="grid gap-3.5 pb-4">
						<Text as="h2" size="title2" weight="bold" className="mt-2">
							{title}
						</Text>
						<div className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-x-5 gap-y-6">
							{inSection.map((note) => (
								<NotebookNoteCard
									key={note.id}
									artifact={note}
									where={
										note.parentId ? byId.get(note.parentId)?.name : undefined
									}
								/>
							))}
						</div>
					</section>
				);
			})}
		</div>
	);
}
