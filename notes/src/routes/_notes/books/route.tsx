import { createFileRoute, Outlet } from "@tanstack/react-router";
import { BooksMobileNavigation } from "@/components/books/mobile-navigation";
import { libraryQueryOptions } from "@/features/books/library";
import { readingStateQueryOptions } from "@/features/books/reading-state";
export const Route = createFileRoute("/_notes/books")({
	loader: async ({ context }) => {
		const library = await context.queryClient.query({
			...libraryQueryOptions,
			staleTime: "static",
		});
		await Promise.all(
			library.entries.map((entry) =>
				context.queryClient.query({
					...readingStateQueryOptions(entry.id),
					staleTime: "static",
				}),
			),
		);
	},
	component: RouteComponent,
});
function RouteComponent() {
	return (
		<>
			<div data-books-page className="min-w-0 pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-0">
				<Outlet />
			</div>
			<BooksMobileNavigation />
		</>
	);
}
