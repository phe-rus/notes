import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { NoteEditor } from "@/features/notebooks/note-editor";
import {
	ALL_NOTES_ID,
	artifactsQueryOptions,
} from "@/features/notebooks/notebook";
import { NotebookNoteList } from "@/features/notebooks/notebook-note-list";
import { visit } from "@/features/notebooks/recent";

export const Route = createFileRoute("/_notes/note/$id")({
	loader: async ({ context, params }) => {
		const artifacts = await context.queryClient.ensureQueryData(
			artifactsQueryOptions,
		);
		if (!artifacts.some((artifact) => artifact.id === params.id)) {
			throw notFound();
		}
	},
	onEnter: ({ params }) => visit(params.id),
	component: RouteComponent,
});

function RouteComponent() {
	const { id } = Route.useParams();
	const { data: artifacts } = useSuspenseQuery(artifactsQueryOptions);
	const note = artifacts.find((artifact) => artifact.id === id);

	return (
		<div className="flex min-h-full">
			<NotebookNoteList
				artifacts={artifacts}
				folderId={note?.parentId ?? ALL_NOTES_ID}
				className="w-80 shrink-0 max-lg:hidden xl:w-96"
			/>
			{note && <NoteEditor note={note} />}
		</div>
	);
}
