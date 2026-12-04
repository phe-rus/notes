import { Text } from "@passui/react/text";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";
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
				className="w-80 shrink-0 max-lg:hidden"
			/>
			<article className="min-w-0 grow px-8 py-6">
				<Text
					as="h2"
					size="large-title"
					weight="semibold"
					className="font-display"
				>
					{note?.name}
				</Text>
				<Text as="p" size="body" tone="tertiary">
					Start writing.
				</Text>
			</article>
		</div>
	);
}
