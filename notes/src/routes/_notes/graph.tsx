import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_notes/graph")({
	staticData: { title: "Graph" },
	component: RouteComponent,
});

function RouteComponent() {
	return (
		<main className="p-4">
			<Empty>
				<EmptyHeader>
					<EmptyTitle>Nothing linked yet</EmptyTitle>
					<EmptyDescription>
						Notes that link to each other show up as a map.
					</EmptyDescription>
				</EmptyHeader>
			</Empty>
		</main>
	);
}
