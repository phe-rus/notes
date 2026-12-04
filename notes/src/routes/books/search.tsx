import { SearchField } from "@passui/react/search-field";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

export const Route = createFileRoute("/books/search")({
	validateSearch: z.object({ q: z.string().optional() }),
	component: RouteComponent,
});

function RouteComponent() {
	const { q = "" } = Route.useSearch();
	const navigate = Route.useNavigate();

	return (
		<section className="p-4">
			<SearchField
				aria-label="Search books"
				placeholder="Search books"
				defaultValue={q}
				autoFocus
				onChange={(event) =>
					navigate({
						search: { q: event.target.value || undefined },
						replace: true,
					})
				}
			/>
		</section>
	);
}
