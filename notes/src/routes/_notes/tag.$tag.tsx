import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import {
	artifactsQueryOptions,
	notesByTag,
} from "@/features/notebooks/notebook";
import { NotebookNoteCard } from "@/features/notebooks/notebook-note-card";

export const Route = createFileRoute("/_notes/tag/$tag")({
	staticData: { list: true },
	loader: ({ context }) =>
		context.queryClient.ensureQueryData(artifactsQueryOptions),
	component: RouteComponent,
});

/** Search by tag: the notes that carry one tag, each a card that opens the note. */
function RouteComponent() {
	const { tag } = Route.useParams();
	const { data: artifacts } = useSuspenseQuery(artifactsQueryOptions);
	const byId = new Map(artifacts.map((artifact) => [artifact.id, artifact]));
	const notes = notesByTag(artifacts).find(([name]) => name === `#${tag}`)?.[1];

	if (!notes) {
		return (
			<Empty>
				<EmptyHeader>
					<EmptyTitle>No notes tagged #{tag}</EmptyTitle>
					<EmptyDescription>
						Write #{tag} in a note to collect it here.
					</EmptyDescription>
				</EmptyHeader>
			</Empty>
		);
	}

	return (
		<div className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-x-5 gap-y-6 px-5 pt-4 pb-10">
			{notes.map((note) => (
				<NotebookNoteCard
					key={note.id}
					artifact={note}
					where={note.parentId ? byId.get(note.parentId)?.name : undefined}
				/>
			))}
		</div>
	);
}
