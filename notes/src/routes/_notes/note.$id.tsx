import { LockIcon } from "@passui/icons/lock";
import { Button } from "@passui/react/button";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { useSelector } from "@tanstack/react-store";
import { useEffect } from "react";
import { NotePage } from "@/features/notebooks/note-page";
import {
	type Artifact,
	artifactBodyQueryOptions,
	artifactsQueryOptions,
} from "@/features/notebooks/notebook";
import { visit } from "@/features/notebooks/recent";
import { revealedSensitiveNote } from "@/features/notebooks/sensitive";

export const Route = createFileRoute("/_notes/note/$id")({
	loader: async ({ context, params }) => {
		const artifacts = await context.queryClient.ensureQueryData(
			artifactsQueryOptions,
		);
		if (!artifacts.some((artifact) => artifact.id === params.id)) {
			throw notFound();
		}
		// The body comes from the note's own file, not from the list.
		if (!artifacts.find((a) => a.id === params.id)?.sensitive) {
			await context.queryClient.ensureQueryData(
				artifactBodyQueryOptions(params.id),
			);
		}
	},
	onEnter: ({ params }) => visit(params.id),
	// Going from one note to another keeps the same route, so it is a stay, not an enter.
	onStay: ({ params }) => visit(params.id),
	component: RouteComponent,
});

function RouteComponent() {
	const { id } = Route.useParams();
	const { data: artifacts } = useSuspenseQuery(artifactsQueryOptions);
	const note = artifacts.find((artifact) => artifact.id === id);
	return (
		note && (
			<NoteAccess
				key={id}
				note={note}
				folderName={artifacts.find((a) => a.id === note.parentId)?.name}
			/>
		)
	);
}

function NoteAccess({
	note,
	folderName,
}: {
	note: Artifact;
	folderName?: string;
}) {
	const revealed = useSelector(revealedSensitiveNote);
	useEffect(
		() => () => {
			if (revealedSensitiveNote.get() === note.id)
				revealedSensitiveNote.set(null);
		},
		[note.id],
	);
	if (note.sensitive && revealed !== note.id) {
		return (
			<Empty className="min-h-full px-6 py-20">
				<LockIcon aria-hidden className="size-7 text-label-secondary" />
				<EmptyHeader>
					<EmptyTitle>Sensitive note</EmptyTitle>
					<EmptyDescription>
						Hidden from previews, search and readable files. Reveal to read or
						edit this note.
					</EmptyDescription>
				</EmptyHeader>
				<Button
					autoFocus
					variant="secondary"
					onClick={() => revealedSensitiveNote.set(note.id)}
				>
					Reveal
				</Button>
			</Empty>
		);
	}
	return <OpenNote note={note} folderName={folderName} />;
}

function OpenNote({
	note,
	folderName,
}: {
	note: Artifact;
	folderName?: string;
}) {
	const { data: body } = useSuspenseQuery(artifactBodyQueryOptions(note.id));

	return (
		note && (
			<NotePage key={note.id} note={note} body={body} folderName={folderName} />
		)
	);
}
