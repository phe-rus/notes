import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_notes/tags")({
	staticData: { title: "Tags" },
	component: RouteComponent,
});

function RouteComponent() {
	return (
		<main className="p-4">
			<Empty>
				<EmptyHeader>
					<EmptyTitle>No tags yet</EmptyTitle>
					<EmptyDescription>
						Tags you add to notes are collected here.
					</EmptyDescription>
				</EmptyHeader>
			</Empty>
		</main>
	);
}
