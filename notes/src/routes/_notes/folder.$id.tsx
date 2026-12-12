import { createFileRoute, notFound } from "@tanstack/react-router";
import { FolderPage } from "@/features/notebooks/database";
import {
	artifactsQueryOptions,
	useListedArtifacts,
} from "@/features/notebooks/notebook";

export const Route = createFileRoute("/_notes/folder/$id")({
	staticData: { list: true },
	validateSearch: (search: Record<string, unknown>): { book?: true } =>
		search.book ? { book: true } : {},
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
	const { book } = Route.useSearch();
	const artifacts = useListedArtifacts();

	const folder = artifacts.find((a) => a.id === id);
	return folder ? (
		<FolderPage
			key={id}
			artifacts={artifacts}
			folder={folder}
			showBook={book === true}
		/>
	) : null;
}
