import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { Layout } from "@passui/react/layout";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { artifactsQueryOptions } from "@/features/notebooks/notebook";
import { NotebookNoteRow } from "@/features/notebooks/notebook-note-row";

export const Route = createFileRoute("/_notes/inbox")({
	staticData: { title: "Inbox" },
	loader: ({ context }) =>
		context.queryClient.ensureQueryData(artifactsQueryOptions),
	component: RouteComponent,
});

function RouteComponent() {
	const { data: artifacts } = useSuspenseQuery(artifactsQueryOptions);
	// Notes that have not been filed into a folder yet.
	const loose = artifacts
		.filter(
			(artifact) => artifact.kind === "file" && artifact.parentId === null,
		)
		.sort((a, b) => b.updatedAt - a.updatedAt);

	return (
		<Layout
			heading={<Layout.Heading title="Inbox" size="compact" />}
			className="mx-auto w-full max-w-2xl px-4 py-2"
		>
			{loose.length === 0 ? (
				<Empty>
					<EmptyHeader>
						<EmptyTitle>Inbox is clear</EmptyTitle>
						<EmptyDescription>
							New notes that are not in a folder wait here until you file them.
						</EmptyDescription>
					</EmptyHeader>
				</Empty>
			) : (
				<section aria-label="Unfiled notes" className="grid gap-0.5">
					{loose.map((artifact) => (
						<NotebookNoteRow
							key={artifact.id}
							artifact={artifact}
							where={undefined}
						/>
					))}
				</section>
			)}
		</Layout>
	);
}
