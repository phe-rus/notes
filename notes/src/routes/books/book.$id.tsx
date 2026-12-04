import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/books/book/$id")({
	component: RouteComponent,
});

function RouteComponent() {
	const { id } = Route.useParams();

	return (
		<article className="p-4" data-book={id}>
			<Empty>
				<EmptyHeader>
					<EmptyTitle>This book is not available</EmptyTitle>
					<EmptyDescription>
						The reader opens books from your library.
					</EmptyDescription>
				</EmptyHeader>
			</Empty>
		</article>
	);
}
