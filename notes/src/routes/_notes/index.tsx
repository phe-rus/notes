import { useListedArtifacts } from "@/features/notebooks/notebook";
import { createFileRoute, redirect } from "@tanstack/react-router";
import {
	ALL_NOTES_ID,
	artifactsQueryOptions,
} from "@/features/notebooks/notebook";
import { NotebookNoteList } from "@/features/notebooks/notebook-note-list";
import { sideAtom } from "@/features/notebooks/side";

let launched = false;

export const Route = createFileRoute("/_notes/")({
	staticData: { title: "All notes", list: true },
	// Only the first visit in a launch opens on the remembered side; "Notebook" always means notes.
	beforeLoad: () => {
		const first = !launched;
		launched = true;
		if (first && sideAtom.get() === "books") throw redirect({ to: "/books" });
	},
	loader: ({ context }) =>
		context.queryClient.ensureQueryData(artifactsQueryOptions),
	component: RouteComponent,
});

function RouteComponent() {
	const artifacts = useListedArtifacts();

	return <NotebookNoteList artifacts={artifacts} folderId={ALL_NOTES_ID} />;
}
