import { FolderIcon } from "@passui/icons/folder";
import { LockIcon } from "@passui/icons/lock";
import { Button } from "@passui/react/button";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { Text } from "@passui/react/text";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { FolderCollection } from "@/components/collections/folder-collection";
import { NoteProperties } from "@/components/collections/note-properties";
import { NotebookEditor } from "@/components/editor/notebook-editor";
import { BookPage } from "@/features/books/book-page";
import { NoteBacklinks } from "@/features/notebooks/connections";
import { InvoiceBar } from "@/features/notebooks/invoice-bar";
import {
	clearNotebookReveal,
	enterNotebookItem,
	itemSearchSchema,
	loadNotebookItem,
} from "@/features/notebooks/item";
import { NoteLook } from "@/features/notebooks/note-look";
import { NoteStartAs } from "@/features/notebooks/note-start-as";
import { NoteSummary } from "@/features/notebooks/note-summary";
import {
	artifactBodyQueryOptions,
	useListedArtifacts,
} from "@/features/notebooks/notebook";
import {
	revealedSensitiveNote,
	useConcealed,
} from "@/features/notebooks/sensitive";
import { checkLock, lockStateQuery } from "@/features/security/lock";
import { messageOf } from "@/features/security/status";
import { UnlockPad } from "@/features/security/unlock-pad";
import { formatWhen } from "@/lib/format-age";

export const Route = createFileRoute("/_notes/$id")({
	validateSearch: itemSearchSchema,
	loader: async ({ context, params }) => {
		if (!(await loadNotebookItem(context.queryClient, params.id)))
			throw notFound();
	},
	onEnter: ({ context, params }) =>
		enterNotebookItem(context.queryClient, params.id),
	onStay: ({ context, params }) =>
		enterNotebookItem(context.queryClient, params.id),
	onLeave: clearNotebookReveal,
	component: RouteComponent,
});

function RouteComponent() {
	const { id } = Route.useParams();
	const { book } = Route.useSearch();
	const artifacts = useListedArtifacts();
	const note = artifacts.find((item) => item.id === id);
	const concealed = useConcealed(note ?? { id, sensitive: true });
	const lock = useQuery({ ...lockStateQuery, enabled: !!note && concealed });
	const body = useQuery({
		...artifactBodyQueryOptions(id),
		enabled: note?.kind === "file" && !concealed,
	});
	const folderName = artifacts.find((item) => item.id === note?.parentId)?.name;
	const onReveal = () => revealedSensitiveNote.set(id);
	const onUnlock = async (secret: string) => {
		const { ok, wait } = await checkLock(secret);
		if (ok) {
			onReveal();
			return null;
		}
		return wait > 0
			? `Too many tries. Wait ${wait} seconds.`
			: lock.data?.kind === "passcode"
				? "Wrong passcode"
				: "Wrong password";
	};
	if (!note) return null;
	return (
		<article
			key={id}
			aria-label={concealed ? "Sensitive item" : note.name}
			className="h-full min-h-0"
		>
			{concealed ? (
				lock.isPending ? null : lock.data?.kind ? (
					<div className="grid min-h-full place-items-center px-6 py-16">
						<UnlockPad
							kind={lock.data.kind}
							title={
								lock.data.kind === "passcode"
									? "Enter passcode"
									: "Enter password"
							}
							hint="This item is sensitive"
							onSubmit={onUnlock}
						/>
					</div>
				) : (
					<Empty className="min-h-full px-6 py-20">
						<LockIcon aria-hidden className="size-7 text-label-secondary" />
						<EmptyHeader>
							<EmptyTitle>
								Sensitive {note.kind === "file" ? "note" : "folder"}
							</EmptyTitle>
							<EmptyDescription>
								Hidden from previews, search and readable files. Reveal to read
								or edit this item. Set a passcode in Settings to lock it.
							</EmptyDescription>
						</EmptyHeader>
						<Button autoFocus variant="secondary" onClick={onReveal}>
							Reveal
						</Button>
					</Empty>
				)
			) : note.kind === "folder" ? (
				<section aria-label={note.name}>
					{note.book && book ? (
						<BookPage folder={note} artifacts={artifacts} />
					) : (
						<FolderCollection key={id} folder={note} artifacts={artifacts} />
					)}
				</section>
			) : body.isError ? (
				<Empty>
					<EmptyHeader>
						<EmptyTitle>Couldn't open this note</EmptyTitle>
						<EmptyDescription>{messageOf(body.error)}</EmptyDescription>
					</EmptyHeader>
					<Button variant="secondary" onClick={() => void body.refetch()}>
						Try again
					</Button>
				</Empty>
			) : body.data !== undefined ? (
				<NotebookEditor
					key={id}
					note={note}
					body={body.data}
					footer={
						note.text.trim() === "" && !note.sensitive ? (
							<NoteStartAs note={note} />
						) : undefined
					}
					header={
						<>
							<NoteLook note={note} />
							{folderName && (
								<div className="flex min-w-0 items-center justify-between gap-4 font-sans">
									<span className="flex min-w-0 items-center gap-1.5">
										<FolderIcon
											className="size-3 shrink-0 text-label-tertiary"
											aria-hidden
										/>
										<Text as="span" size="caption" tone="secondary" truncate>
											{folderName}
										</Text>
									</span>
									<span className="flex shrink-0 items-center gap-1">
										<NoteBacklinks note={note} />
										<Text
											as="span"
											size="caption2"
											tone="tertiary"
											className="tabular-nums"
										>
											Updated {formatWhen(note.updatedAt, Date.now())}
										</Text>
									</span>
								</div>
							)}
							<InvoiceBar note={note} />
							<NoteSummary note={note} />
							<NoteProperties
								note={note}
								folder={artifacts.find((a) => a.id === note.parentId)}
							/>
						</>
					}
				/>
			) : (
				<Text role="status" tone="secondary" className="px-6 py-16">
					Opening note…
				</Text>
			)}
		</article>
	);
}
