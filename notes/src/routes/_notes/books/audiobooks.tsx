import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_notes/books/audiobooks")({
	staticData: { title: "Audiobooks" },
	component: RouteComponent,
});

function RouteComponent() {
	return (
		<section className="grid p-4">
			<Empty>
				<EmptyHeader>
					<EmptyTitle>Audiobooks</EmptyTitle>
					<EmptyDescription>
						Listening to books in our own narration voices is coming.
					</EmptyDescription>
				</EmptyHeader>
			</Empty>
		</section>
	);
}
