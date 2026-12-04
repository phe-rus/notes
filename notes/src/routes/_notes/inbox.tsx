import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { ItemGroup } from "@passui/react/item";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { artifactsQueryOptions } from "@/features/notebooks/notebook";
import { NotebookItem } from "@/features/notebooks/notebook-item";

export const Route = createFileRoute("/_notes/inbox")({
	staticData: { title: "Inbox" },
	loader: ({ context }) =>
		context.queryClient.ensureQueryData(artifactsQueryOptions),
	component: RouteComponent,
});

function RouteComponent() {
	const { data: artifacts } = useSuspenseQuery(artifactsQueryOptions);
	// Notes that have not been filed into a folder yet.
	const loose = artifacts.filter(
		(artifact) => artifact.kind === "file" && artifact.parentId === null,
	);

	return (
		<main className="p-4">
			{loose.length === 0 ? (
				<Empty>
					<EmptyHeader>
						<EmptyTitle>Inbox is clear</EmptyTitle>
						<EmptyDescription>
							New notes that are not in a folder wait here until you file them.
						</EmptyDescription>
					</EmptyHeader>
				</Empty>
			) : (
				<ItemGroup>
					{loose.map((artifact) => (
						<NotebookItem key={artifact.id} artifact={artifact} />
					))}
				</ItemGroup>
			)}
		</main>
	);
}
