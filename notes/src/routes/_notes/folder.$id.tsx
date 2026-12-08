import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { FolderPage } from "@/features/notebooks/database";
import { artifactsQueryOptions } from "@/features/notebooks/notebook";

export const Route = createFileRoute("/_notes/folder/$id")({
	staticData: { list: true },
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

	const folder = artifacts.find((a) => a.id === id);
	return folder ? (
		<FolderPage key={id} artifacts={artifacts} folder={folder} />
	) : null;
}
