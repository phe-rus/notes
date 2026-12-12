import { isSheetBody, NoteEditor, SheetPage } from "@notables/kernel/document";
import { FolderIcon } from "@passui/icons/folder";
import { Text } from "@passui/react/text";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useSelector } from "@tanstack/react-store";
import { externalEdits } from "@/features/notebooks/external";
import { NoteSummary } from "@/features/notebooks/note-summary";
import {
	type Artifact,
	artifactBodyQueryOptions,
	refreshNotebook,
	useArtifacts,
} from "@/features/notebooks/notebook";
import { useRevealGuard } from "@/features/security/reveal-guard";
import { formatWhen } from "@/lib/format-age";
import { invokeCommand } from "@/lib/platform";
import { NoteBacklinks } from "./connections";
import { FolderPage, NoteProperties } from "./database";
import { historyRequested } from "./history";
import { InvoiceBar } from "./invoice-bar";
import {
	noteFlushers,
	noteHeadingInserters,
	notePageAppenders,
} from "./note-lifecycle";
import { NoteLook } from "./note-look";
import { NoteStartAs } from "./note-start-as";

/** The margin comments kept on a note, as the editor takes them; anything unreadable counts as none. */
function readComments(
	stored: unknown,
): Record<string, { text: string; at: number }> {
	if (typeof stored !== "string") return {};
	try {
		const parsed: unknown = JSON.parse(stored);
		if (!parsed || typeof parsed !== "object") return {};

		return Object.fromEntries(
			Object.entries(parsed).filter(
				(entry): entry is [string, { text: string; at: number }] =>
					typeof entry[1]?.text === "string" &&
					typeof entry[1]?.at === "number",
			),
		);
	} catch {
		return {};
	}
}

/** The saved words of a note a synced block shows; the block re-renders when any place saves them. */
function useSyncedBody(id: string) {
	return useQuery({ ...artifactBodyQueryOptions(id), enabled: id !== "" }).data;
}

type Props = {
	note: Artifact;
	/** The body the note opens with, read from its file. */
	body: string;
	/** The folder the note sits in, as the small line above the title. */
	folderName?: string;
};

/** A note's page: the kernel's editor, with the notebook's folder line, summary band and saving around it. */
export function NotePage({ note, body, folderName }: Props) {
	const { artifacts, create, updateBody, rename, remove, showName } =
		useArtifacts();
	const navigate = useNavigate();
	const client = useQueryClient();
	// An edit made outside the app gives the page a fresh editor, so it shows the new text.
	const outside = useSelector(externalEdits);
	const requested = useSelector(historyRequested);
	const guard = useRevealGuard();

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
					note.props["notables:width"] === "narrow" ||
					note.props["notables:width"] === "wide"
						? note.props["notables:width"]
						: undefined
				}
				smallText={note.props["notables:small"] === "1"}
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
					void invokeCommand("set_comments", {
						args: { id: note.id, comments: JSON.stringify(next) },
					}).then(() => refreshNotebook(client))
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
						<FolderPage folder={folder} artifacts={artifacts} />
					) : null;
				}}
				onOpenNote={(id) => void navigate({ to: "/note/$id", params: { id } })}
				reloadKey={outside}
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
				onOpenTag={(tag) => void navigate({ to: "/tag/$tag", params: { tag } })}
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
						await invokeCommand("erase_artifact", { args: { id: note.id } });
						await refreshNotebook(client);
					})()
				}
			/>
		</>
	);
}
