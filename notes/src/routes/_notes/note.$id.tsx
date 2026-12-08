import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { NotePage } from "@/features/notebooks/note-page";
import {
	artifactBodyQueryOptions,
	artifactsQueryOptions,
} from "@/features/notebooks/notebook";
import { visit } from "@/features/notebooks/recent";

export const Route = createFileRoute("/_notes/note/$id")({
	loader: async ({ context, params }) => {
		const artifacts = await context.queryClient.ensureQueryData(
			artifactsQueryOptions,
		);
		if (!artifacts.some((artifact) => artifact.id === params.id)) {
			throw notFound();
		}
		// The body comes from the note's own file, not from the list.
		await context.queryClient.ensureQueryData(
			artifactBodyQueryOptions(params.id),
		);
	},
	onEnter: ({ params }) => visit(params.id),
	// Going from one note to another keeps the same route, so it is a stay, not an enter.
	onStay: ({ params }) => visit(params.id),
	component: RouteComponent,
});

function RouteComponent() {
	const { id } = Route.useParams();
	const { data: artifacts } = useSuspenseQuery(artifactsQueryOptions);
	const { data: body } = useSuspenseQuery(artifactBodyQueryOptions(id));
	const note = artifacts.find((artifact) => artifact.id === id);

	return (
		note && (
			<NotePage
				key={note.id}
				note={note}
				body={body}
				folderName={artifacts.find((a) => a.id === note.parentId)?.name}
			/>
		)
	);
}
