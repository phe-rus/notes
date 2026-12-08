import { createFileRoute } from "@tanstack/react-router";
import { SearchPage } from "@/features/notebooks/search-page";
export const Route = createFileRoute("/_notes/search")({
	staticData: { title: "Search" },
	validateSearch: (search: Record<string, unknown>): { q?: string } => ({
		q: typeof search.q === "string" ? search.q : undefined,
	}),
	component: RouteComponent,
});
function RouteComponent() {
	const { q = "" } = Route.useSearch();
	const navigate = Route.useNavigate();
	return (
		<SearchPage
			query={q}
			onQuery={(query) =>
				void navigate({ search: { q: query || undefined }, replace: true })
			}
		/>
	);
}
