import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/books/library")({
	component: RouteComponent,
});

function RouteComponent() {
	return (
		<section className="p-4">
			<Empty>
				<EmptyHeader>
					<EmptyTitle>Your library is empty</EmptyTitle>
					<EmptyDescription>
						Books you add or download show up here.
					</EmptyDescription>
				</EmptyHeader>
			</Empty>
		</section>
	);
}
