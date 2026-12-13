import {
	createFileRoute,
	Link,
	Outlet,
	useLocation,
} from "@tanstack/react-router";
import { libraryQueryOptions } from "@/features/books/library";
export const Route = createFileRoute("/_notes/books")({
	loader: ({ context }) =>
		context.queryClient.query({ ...libraryQueryOptions, staleTime: "static" }),
	component: RouteComponent,
});
function RouteComponent() {
	const reading = useLocation({
		select: (location) => location.pathname.startsWith("/books/read/"),
	});
	return (
		<div className="flex h-full min-h-0 flex-col">
			{!reading && (
				<nav
					aria-label="Books navigation"
					className="flex shrink-0 flex-wrap gap-1 border-b border-separator/50 px-3 py-2 md:hidden"
				>
					{[
						{ to: "/books", label: "Home" },
						{ to: "/books/library", label: "Library" },
						{ to: "/books/store", label: "Discover" },
						{ to: "/books/sources", label: "Sources" },
					].map((link) => (
						<Link
							key={link.to}
							to={link.to}
							activeOptions={{ exact: true }}
							activeProps={{ className: "bg-accent-soft text-accent-text" }}
							className="rounded-full px-3 py-1.5 text-footnote text-label no-underline"
						>
							{link.label}
						</Link>
					))}
				</nav>
			)}
			<div className="relative min-h-0 flex-1 overflow-y-auto">
				<Outlet />
			</div>
		</div>
	);
}
