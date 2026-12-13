import { isSheetBody, NoteEditor, SheetPage } from "@notables/kernel/document";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useSelector } from "@tanstack/react-store";
import type { ReactNode } from "react";
import { FolderCollection } from "@/components/collections/folder-collection";
import {
	eraseEmptyDraft,
	readComments,
	saveNoteComments,
	useSyncedBody,
} from "@/features/editor/editor";
import { externalEdits } from "@/features/notebooks/external";
import { historyRequested } from "@/features/notebooks/history";
import {
	noteFlushers,
	noteHeadingInserters,
	notePageAppenders,
} from "@/features/notebooks/note-lifecycle";
import { type Artifact, useArtifacts } from "@/features/notebooks/notebook";
import { useRevealGuard } from "@/features/security/reveal-guard";
import { preferences } from "@/features/settings/preferences";

type Props = {
	note: Artifact;
	body: string;
	header?: ReactNode;
	footer?: ReactNode;
};

export function NotebookEditor({ note, body, header, footer }: Props) {
	const { artifacts, create, updateBody, rename, remove, showName } =
		useArtifacts();
	const navigate = useNavigate();
	const client = useQueryClient();
	// An edit made outside the app gives the page a fresh editor, so it shows the new text.
	const outside = useSelector(externalEdits);
	const requested = useSelector(historyRequested);
	const guard = useRevealGuard();
	const appearance = useSelector(preferences);

	// A note that is only a spreadsheet opens as the spreadsheet: the page is the sheet.
	if (isSheetBody(body))
		return (
			<SheetPage
				key={`${note.id}:${outside}`}
				body={body}
				suspended={requested === note.id}
				onSave={(text, plain) =>
					updateBody.mutateAsync({ id: note.id, body: text, text: plain })
				}
			/>
		);

	return (
		<>
			{guard.dialog}
			<NoteEditor
				onRevealSecret={guard.confirm}
				suspended={requested === note.id}
				id={note.id}
				name={note.name}
				width={
					appearance.pageWidth === "standard" ? undefined : appearance.pageWidth
				}
				smallText={appearance.pageSmallText}
				onAddHeadingReady={(add) => {
					if (add) noteHeadingInserters.set(note.id, add);
					else noteHeadingInserters.delete(note.id);
				}}
				body={body}
				onCreateSubnote={async () =>
					(
						await create.mutateAsync({
							name: "Untitled",
							kind: "file",
							parentId: note.id,
						})
					).id
				}
				onAppendPageReady={(append) => {
					if (append) notePageAppenders.set(note.id, append);
					else notePageAppenders.delete(note.id);
				}}
				referenceTargets={artifacts
					.filter((a) => a.kind === "file" && !a.sensitive)
					.map((a) => ({
						id: a.id,
						name: a.name,
						text: a.text,
						parentId: a.parentId,
					}))}
				comments={readComments(note.props["notables:comments"])}
				onCommentsChange={(next) =>
					void saveNoteComments({ client, id: note.id, comments: next })
				}
				syncedBlocks={{
					useBody: useSyncedBody,
					save: (id, body, text) => updateBody.mutateAsync({ id, body, text }),
					create: async () =>
						(
							await create.mutateAsync({
								name: "Synced block",
								kind: "file",
								parentId: note.id,
							})
						).id,
				}}
				databaseFolders={artifacts
					.filter((a) => a.kind === "folder" && !a.sensitive)
					.map((a) => ({
						id: a.id,
						name: a.name,
						database: a.database?.enabled === true,
					}))}
				renderDatabase={(folderId) => {
					const folder = artifacts.find((a) => a.id === folderId);
					return folder ? (
						<FolderCollection folder={folder} artifacts={artifacts} />
					) : null;
				}}
				onOpenNote={(id) => void navigate({ to: "/$id", params: { id } })}
				reloadKey={outside}
				footer={footer}
				header={header}
				onOpenTag={(tag) =>
					void navigate({ to: "/search", search: { tag, folder: "all" } })
				}
				onFlushReady={(ready) => {
					if (ready) noteFlushers.set(note.id, ready);
					else noteFlushers.delete(note.id);
				}}
				onSave={(text, plain) =>
					updateBody.mutateAsync({ id: note.id, body: text, text: plain })
				}
				onRename={(name) => rename.mutateAsync({ ...note, name })}
				onShowName={(name) => void showName(note.id, name)}
				onDiscard={() =>
					void (async () => {
						await remove.mutateAsync(note.id);
						// An empty note is not kept at all, not even in Recently deleted.
						await eraseEmptyDraft(client, note.id);
					})()
				}
			/>
		</>
	);
}
