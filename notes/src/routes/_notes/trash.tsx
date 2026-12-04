import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_notes/trash")({
	staticData: { title: "Trash" },
	component: RouteComponent,
});

function RouteComponent() {
	return (
		<main className="p-4">
			<Empty>
				<EmptyHeader>
					<EmptyTitle>Trash is empty</EmptyTitle>
					<EmptyDescription>
						Deleted notes wait here before they are gone for good.
					</EmptyDescription>
				</EmptyHeader>
			</Empty>
		</main>
	);
}
