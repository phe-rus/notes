import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { artifactsQueryOptions } from "@/features/notebooks/notebook";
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
		<article className="px-4 py-2">
			<h2 className="text-title3 font-semibold text-label">{note?.name}</h2>
			<p className="text-body text-label-secondary">This note is empty.</p>
		</article>
	);
}
