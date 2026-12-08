import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { createFileRoute } from "@tanstack/react-router";
import { BOOKS_PAGE } from "@/features/books/books-page";

export const Route = createFileRoute("/_notes/books/store")({
	staticData: { title: "Store" },
	component: RouteComponent,
});

function RouteComponent() {
	return (
		<section className={`${BOOKS_PAGE} gap-4`}>
			<Empty>
				<EmptyHeader>
					<EmptyTitle>Store</EmptyTitle>
					<EmptyDescription>
						The Store is where you will find books to read.
					</EmptyDescription>
				</EmptyHeader>
			</Empty>
		</section>
	);
}
