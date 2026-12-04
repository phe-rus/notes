import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { ItemGroup } from "@passui/react/item";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";
import {
	ALL_NOTES_ID,
	artifactsQueryOptions,
} from "@/features/notebooks/notebook";
import { NotebookItem } from "@/features/notebooks/notebook-item";

export const Route = createFileRoute("/_notes/folder/$id")({
	staticData: { title: "Folder" },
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
	const inside = artifacts.filter((artifact) =>
		id === ALL_NOTES_ID
			? artifact.id !== ALL_NOTES_ID
			: artifact.parentId === id,
	);

	return (
		<main className="p-4">
			{inside.length === 0 ? (
				<Empty>
					<EmptyHeader>
						<EmptyTitle>Nothing here yet</EmptyTitle>
						<EmptyDescription>
							Notes you add to this folder show up here.
						</EmptyDescription>
					</EmptyHeader>
				</Empty>
			) : (
				<ItemGroup>
					{inside.map((artifact) => (
						<NotebookItem key={artifact.id} artifact={artifact} />
					))}
				</ItemGroup>
			)}
		</main>
	);
}
