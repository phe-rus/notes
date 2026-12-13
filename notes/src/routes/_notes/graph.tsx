import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { Text } from "@passui/react/text";
import { createFileRoute, Link } from "@tanstack/react-router";
import { MindMap } from "@/components/mind-maps/mind-map";
import {
	hasMindMap,
	mindMapSearchSchema,
} from "@/features/mind-maps/mind-maps";
import {
	artifactsQueryOptions,
	useListedArtifacts,
} from "@/features/notebooks/notebook";

export const Route = createFileRoute("/_notes/graph")({
	validateSearch: mindMapSearchSchema,
	loader: ({ context }) =>
		context.queryClient.query({
			...artifactsQueryOptions,
			staleTime: "static",
		}),
	staticData: { title: "Mind maps" },
	component: RouteComponent,
});

function RouteComponent() {
	const { map } = Route.useSearch();
	const artifacts = useListedArtifacts();
	const current = artifacts.find((item) => item.id === map);
	const maps = artifacts.filter(hasMindMap);

	return (
		<section className="h-full min-h-0" aria-label="Mind maps">
			{hasMindMap(current) && current ? (
				<MindMap key={current.id} folderId={current.id} />
			) : maps.length ? (
				<ul className="grid list-none gap-2 px-5 pt-4 pb-10">
					{maps.map((item) => (
						<li key={item.id}>
							<Link
								to="/graph"
								search={{ map: item.id }}
								className="block rounded-xl px-3 py-3 no-underline hover:bg-fill/60"
							>
								<Text weight="semibold">{item.name}</Text>
							</Link>
						</li>
					))}
				</ul>
			) : (
				<Empty>
					<EmptyHeader>
						<EmptyTitle>No mind maps started</EmptyTitle>
						<EmptyDescription>
							Choose Create mind map from a folder's menu to start one.
						</EmptyDescription>
					</EmptyHeader>
				</Empty>
			)}
		</section>
	);
}
