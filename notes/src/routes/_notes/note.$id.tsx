import { useListedArtifacts } from "@/features/notebooks/notebook";
import { LockIcon } from "@passui/icons/lock";
import { checkLock, lockStateQuery } from "@/features/security/lock";
import { UnlockPad } from "@/features/security/unlock-pad";
import { Button } from "@passui/react/button";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { useEffect } from "react";
import { NotePage } from "@/features/notebooks/note-page";
import {
	type Artifact,
	artifactBodyQueryOptions,
	artifactsQueryOptions,
} from "@/features/notebooks/notebook";
import { visit } from "@/features/notebooks/recent";
import {
	revealedSensitiveNote,
	useConcealed,
} from "@/features/notebooks/sensitive";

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
	const artifacts = useListedArtifacts();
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
	const concealed = useConcealed(note);
	useEffect(
		() => () => {
			if (revealedSensitiveNote.get() === note.id)
				revealedSensitiveNote.set(null);
		},
		[note.id],
	);
	if (concealed) return <Concealed note={note} />;
	return <OpenNote note={note} folderName={folderName} />;
}

/** A sensitive note, closed: the passcode or password pad when this device has a lock, a plain Reveal when it does not. */
function Concealed({ note }: { note: Artifact }) {
	const lock = useQuery(lockStateQuery);
	const reveal = () => revealedSensitiveNote.set(note.id);
	if (lock.isPending) return null;
	if (lock.data?.kind) {
		const kind = lock.data.kind;

		return (
			<div className="grid min-h-full place-items-center px-6 py-16">
				<UnlockPad
					kind={kind}
					title={kind === "passcode" ? "Enter passcode" : "Enter password"}
					hint="This note is sensitive"
					onSubmit={async (secret) => {
						const { ok, wait } = await checkLock(secret);
						if (ok) {
							reveal();

							return null;
						}

						return wait > 0
							? `Too many tries. Wait ${wait} seconds.`
							: kind === "passcode"
								? "Wrong passcode"
								: "Wrong password";
					}}
				/>
			</div>
		);
	}

	return (
		<Empty className="min-h-full px-6 py-20">
			<LockIcon aria-hidden className="size-7 text-label-secondary" />
			<EmptyHeader>
				<EmptyTitle>Sensitive note</EmptyTitle>
				<EmptyDescription>
					Hidden from previews, search and readable files. Reveal to read or
					edit this note. Set a passcode in Settings to lock it.
				</EmptyDescription>
			</EmptyHeader>
			<Button autoFocus variant="secondary" onClick={reveal}>
				Reveal
			</Button>
		</Empty>
	);
}

function OpenNote({
	note,
	folderName,
}: {
	note: Artifact;
	folderName?: string;
}) {
	const { data: body } = useSuspenseQuery(artifactBodyQueryOptions(note.id));

	return <NotePage note={note} body={body} folderName={folderName} />;
}
