import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/books/store")({
	component: RouteComponent,
});

function RouteComponent() {
	return (
		<section className="p-4">
			<Empty>
				<EmptyHeader>
					<EmptyTitle>The store is closed for now</EmptyTitle>
					<EmptyDescription>
						Books to read and listen to will be here.
					</EmptyDescription>
				</EmptyHeader>
			</Empty>
		</section>
	);
}
