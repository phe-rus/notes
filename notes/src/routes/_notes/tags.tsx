import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { Text } from "@passui/react/text";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import {
	artifactsQueryOptions,
	notesByTag,
} from "@/features/notebooks/notebook";
import { NotebookNoteCard } from "@/features/notebooks/notebook-note-card";
import { tagHue } from "@/lib/tag-hue";

export const Route = createFileRoute("/_notes/tags")({
	staticData: { title: "Tags", list: true },
	loader: ({ context }) =>
		context.queryClient.ensureQueryData(artifactsQueryOptions),
	component: RouteComponent,
});

function RouteComponent() {
	const { data: artifacts } = useSuspenseQuery(artifactsQueryOptions);
	const byId = new Map(artifacts.map((artifact) => [artifact.id, artifact]));
	const tags = notesByTag(artifacts);

	if (tags.length === 0) {
		return (
			<Empty>
				<EmptyHeader>
					<EmptyTitle>No tags yet</EmptyTitle>
					<EmptyDescription>
						Type #ideas in any note and it is collected here.
					</EmptyDescription>
				</EmptyHeader>
			</Empty>
		);
	}

	return (
		<div className="grid gap-8 px-5 pt-2 pb-10">
			{tags.map(([tag, notes]) => (
				<section key={tag} className="grid gap-3.5">
					<div className="flex items-center gap-2.5">
						<span
							className="tag-colored rounded-full px-3 py-1 text-title3 font-semibold leading-none"
							style={{ "--tag-hue": tagHue(tag) } as React.CSSProperties}
						>
							{tag}
						</span>
						<Text as="span" size="footnote" tone="secondary">
							{notes.length} {notes.length === 1 ? "note" : "notes"}
						</Text>
					</div>
					<div className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-x-5 gap-y-6">
						{notes.map((note) => (
							<NotebookNoteCard
								key={note.id}
								artifact={note}
								where={
									note.parentId ? byId.get(note.parentId)?.name : undefined
								}
							/>
						))}
					</div>
				</section>
			))}
		</div>
	);
}
