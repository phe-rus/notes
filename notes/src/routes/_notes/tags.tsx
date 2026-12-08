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

export const Route = createFileRoute("/_notes/tags")({
	staticData: { title: "Tags", list: true },
	loader: ({ context }) =>
		context.queryClient.ensureQueryData(artifactsQueryOptions),
	component: RouteComponent,
});

function RouteComponent() {
	const { data: artifacts } = useSuspenseQuery(artifactsQueryOptions);
	const byId = new Map(artifacts.map((artifact) => [artifact.id, artifact]));
	const tags = notesByTag(artifacts);
	// Every note that carries a tag, once, most recently changed first.
	const tagged = [...new Set(tags.flatMap(([, notes]) => notes))].sort(
		(a, b) => b.updatedAt - a.updatedAt,
	);

	if (tags.length === 0) {
		return (
			<Empty>
				<EmptyHeader>
					<EmptyTitle>No tags yet</EmptyTitle>
					<EmptyDescription>
						Type #ideas in any note and it is collected here.
					</EmptyDescription>
				</EmptyHeader>
			</Empty>
		);
	}

	return (
		<div className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-x-5 gap-y-6 px-5 pt-4 pb-10">
			{tagged.map((note) => (
				<NotebookNoteCard
					key={note.id}
					artifact={note}
					showTags
					where={note.parentId ? byId.get(note.parentId)?.name : undefined}
				/>
			))}
		</div>
	);
}
