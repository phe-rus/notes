import { tagHue } from "@notables/kernel/utils/tag-hue";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { Text } from "@passui/react/text";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
	type Artifact,
	artifactsQueryOptions,
	notesByTag,
	useListedArtifacts,
} from "@/features/notebooks/notebook";
import { NotebookNoteCard } from "@/features/notebooks/notebook-note-card";

export const Route = createFileRoute("/_notes/tags")({
	staticData: { title: "Tags", list: true },
	loader: ({ context }) =>
		context.queryClient.ensureQueryData(artifactsQueryOptions),
	component: RouteComponent,
});

function RouteComponent() {
	const artifacts = useListedArtifacts();
	const byId = new Map(artifacts.map((artifact) => [artifact.id, artifact]));
	const tags = notesByTag(artifacts);
	// Every note that carries a tag, once, most recently changed first.
	const tagged = [...new Set(tags.flatMap(([, notes]) => notes))].sort(
		(a, b) => b.updatedAt - a.updatedAt,
	);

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
		<>
			<PhoneTags tags={tags} />
			<div className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-x-5 gap-y-6 px-5 pt-4 pb-10 max-md:hidden">
				{tagged.map((note) => (
					<NotebookNoteCard
						key={note.id}
						artifact={note}
						showTags
						where={note.parentId ? byId.get(note.parentId)?.name : undefined}
					/>
				))}
			</div>
		</>
	);
}

/** Tags on a phone, as the Tags board draws them: coloured chips with counts, and the picked tag's notes below. */
function PhoneTags({ tags }: { tags: Array<[string, Artifact[]]> }) {
	const [picked, setPicked] = useState<string | null>(null);
	const current = tags.find(([tag]) => tag === picked) ?? tags[0];
	return (
		<div className="grid gap-5 px-4 pt-14 pb-28 md:hidden">
			<div>
				<Text
					as="h1"
					weight="bold"
					className="px-1 text-[34px]! leading-[41px]! tracking-tight"
				>
					Tags
				</Text>
				<Text size="subheadline" tone="secondary" className="px-1">
					{tags.length} tags · across every folder
				</Text>
			</div>
			<div className="flex flex-wrap gap-2">
				{tags.map(([tag, notes]) => {
					const on = tag === current?.[0];
					return (
						<button
							key={tag}
							type="button"
							aria-pressed={on}
							onClick={() => setPicked(tag)}
							style={{ "--hue": tagHue(tag) } as React.CSSProperties}
							className={
								on
									? "flex items-center gap-1.5 rounded-full bg-accent px-3 py-1.5 font-semibold text-subheadline text-white"
									: "flex items-center gap-1.5 rounded-full border border-separator/60 bg-paper px-3 py-1.5 font-semibold text-label text-subheadline"
							}
						>
							<span className={on ? "" : "text-[oklch(0.62_0.15_var(--hue))]"}>
								#
							</span>
							{tag.replace(/^#/, "")}
							<span className="rounded-full bg-fill/60 px-1.5 text-footnote tabular-nums text-label-secondary">
								{notes.length}
							</span>
						</button>
					);
				})}
			</div>
			{current && (
				<section className="grid gap-2">
					<div className="flex items-baseline justify-between px-1">
						<Text as="h2" size="title3" weight="bold">
							{current[0]}
						</Text>
						<Text size="footnote" tone="secondary">
							{current[1].length} {current[1].length === 1 ? "note" : "notes"}
						</Text>
					</div>
					<div className="overflow-hidden rounded-[20px] border border-separator/60 bg-paper">
						{current[1].map((note) => (
							<Link
								key={note.id}
								to="/note/$id"
								params={{ id: note.id }}
								className="grid gap-0.5 border-separator/60 border-b px-4 py-3 no-underline last:border-b-0"
							>
								<Text weight="bold" className="text-label!">
									{note.name}
								</Text>
								<Text size="footnote" tone="tertiary">
									Edited {new Date(note.updatedAt).toLocaleDateString()}
								</Text>
							</Link>
						))}
					</div>
				</section>
			)}
		</div>
	);
}
