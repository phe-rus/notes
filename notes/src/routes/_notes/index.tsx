import { Text } from "@passui/react/text";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import {
	ALL_NOTES_ID,
	artifactsQueryOptions,
} from "@/features/notebooks/notebook";
import { NotebookNoteList } from "@/features/notebooks/notebook-note-list";

export const Route = createFileRoute("/_notes/")({
	staticData: { title: "All notes" },
	loader: ({ context }) =>
		context.queryClient.ensureQueryData(artifactsQueryOptions),
	component: RouteComponent,
});

function RouteComponent() {
	const { data: artifacts } = useSuspenseQuery(artifactsQueryOptions);

	return (
		<div className="flex min-h-full">
			<NotebookNoteList
				artifacts={artifacts}
				folderId={ALL_NOTES_ID}
				className="w-full md:w-80 md:shrink-0 xl:w-96"
			/>
			<section className="grid min-w-0 grow place-items-center max-md:hidden">
				<Text as="p" size="body" tone="tertiary">
					Pick a note to read it, or press New note.
				</Text>
			</section>
		</div>
	);
}
