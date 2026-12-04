import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { ItemGroup } from "@passui/react/item";
import { SearchField } from "@passui/react/search-field";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import {
	ALL_NOTES_ID,
	artifactsQueryOptions,
} from "@/features/notebooks/notebook";
import { NotebookItem } from "@/features/notebooks/notebook-item";

export const Route = createFileRoute("/_notes/search")({
	staticData: { title: "Search" },
	validateSearch: z.object({ q: z.string().optional() }),
	loader: ({ context }) =>
		context.queryClient.ensureQueryData(artifactsQueryOptions),
	component: RouteComponent,
});

function RouteComponent() {
	const { q = "" } = Route.useSearch();
	const navigate = Route.useNavigate();
	const { data: artifacts } = useSuspenseQuery(artifactsQueryOptions);
	const needle = q.trim().toLowerCase();
	const results = needle
		? artifacts.filter(
				(artifact) =>
					artifact.id !== ALL_NOTES_ID &&
					artifact.name.toLowerCase().includes(needle),
			)
		: [];

	return (
		<main className="grid gap-4 p-4">
			<SearchField
				aria-label="Search notes"
				placeholder="Search notes"
				defaultValue={q}
				autoFocus
				onChange={(event) =>
					navigate({
						search: { q: event.target.value || undefined },
						replace: true,
					})
				}
			/>
			{needle && results.length === 0 && (
				<Empty>
					<EmptyHeader>
						<EmptyTitle>No matches</EmptyTitle>
						<EmptyDescription>Nothing is named “{q}”.</EmptyDescription>
					</EmptyHeader>
				</Empty>
			)}
			<ItemGroup>
				{results.map((artifact) => (
					<NotebookItem key={artifact.id} artifact={artifact} />
				))}
			</ItemGroup>
		</main>
	);
}
