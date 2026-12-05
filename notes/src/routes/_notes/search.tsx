import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { Layout } from "@passui/react/layout";
import { SearchField } from "@passui/react/search-field";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { textOf } from "@/features/notebooks/note-document";
import {
	ALL_NOTES_ID,
	artifactsQueryOptions,
} from "@/features/notebooks/notebook";
import { NotebookNoteRow } from "@/features/notebooks/notebook-note-row";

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
	const byId = new Map(artifacts.map((artifact) => [artifact.id, artifact]));
	const needle = q.trim().toLowerCase();
	const results = needle
		? artifacts.filter(
				(artifact) =>
					artifact.id !== ALL_NOTES_ID &&
					`${artifact.name} ${textOf(artifact.body)}`
						.toLowerCase()
						.includes(needle),
			)
		: [];

	return (
		<Layout
			heading={<Layout.Heading title="Search" size="compact" />}
			className="mx-auto w-full max-w-2xl px-4 py-2"
		>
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
						<EmptyDescription>Nothing mentions “{q}”.</EmptyDescription>
					</EmptyHeader>
				</Empty>
			)}
			<section aria-label="Results" className="mt-2 grid gap-0.5">
				{results.map((artifact) => (
					<NotebookNoteRow
						key={artifact.id}
						artifact={artifact}
						where={
							artifact.parentId ? byId.get(artifact.parentId)?.name : undefined
						}
					/>
				))}
			</section>
		</Layout>
	);
}
