import { createFileRoute, Outlet } from "@tanstack/react-router";
import { booksQueryOptions } from "@/features/books/book";
import { readingStateQueryOptions } from "@/features/books/reading-state";
export const Route = createFileRoute("/_notes/books")({
	loader: async ({ context }) => {
		const books = await context.queryClient.query({
			...booksQueryOptions,
			staleTime: "static",
		});
		await Promise.all(
			books.map(({ book }) =>
				context.queryClient.query({
					...readingStateQueryOptions(book.id),
					staleTime: "static",
				}),
			),
		);
	},
	component: RouteComponent,
});
function RouteComponent() {
	return <Outlet />;
}
