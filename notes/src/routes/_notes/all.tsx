import { createFileRoute } from "@tanstack/react-router";
import {
	ALL_NOTES_ID,
	artifactsQueryOptions,
	useListedArtifacts,
} from "@/features/notebooks/notebook";
import { NotebookNoteList } from "@/features/notebooks/notebook-note-list";

/** Every note in one list: where a phone's "All notes" row goes, since its front page is the Library. */
export const Route = createFileRoute("/_notes/all")({
	staticData: { title: "All notes", list: true },
	loader: ({ context }) =>
		context.queryClient.ensureQueryData(artifactsQueryOptions),
	component: RouteComponent,
});

function RouteComponent() {
	const artifacts = useListedArtifacts();

	return <NotebookNoteList artifacts={artifacts} folderId={ALL_NOTES_ID} />;
}
