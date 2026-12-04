import { Text } from "@passui/react/text";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { artifactsQueryOptions } from "@/features/notebooks/notebook";
import { NotebookNoteList } from "@/features/notebooks/notebook-note-list";

export const Route = createFileRoute("/_notes/folder/$id")({
	loader: async ({ context, params }) => {
		const artifacts = await context.queryClient.ensureQueryData(
			artifactsQueryOptions,
		);
		if (!artifacts.some((artifact) => artifact.id === params.id)) {
			throw notFound();
		}
	},
	component: RouteComponent,
});

function RouteComponent() {
	const { id } = Route.useParams();
	const { data: artifacts } = useSuspenseQuery(artifactsQueryOptions);

	return (
		<div className="flex min-h-full">
			<NotebookNoteList
				artifacts={artifacts}
				folderId={id}
				className="w-full md:w-80 md:shrink-0 xl:w-96"
			/>
			<section className="grid min-w-0 grow place-items-center max-md:hidden">
				<Text as="p" size="body" tone="tertiary">
					Pick a note to read it.
				</Text>
			</section>
		</div>
	);
}
