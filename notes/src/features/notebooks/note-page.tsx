import { isSheetBody, NoteEditor, SheetPage } from "@notables/kernel/document";
import { FolderIcon } from "@passui/icons/folder";
import { Text } from "@passui/react/text";
import { useNavigate } from "@tanstack/react-router";
import { useSelector } from "@tanstack/react-store";
import { externalEdits } from "@/features/notebooks/external";
import { NoteSummary } from "@/features/notebooks/note-summary";
import { type Artifact, useArtifacts } from "@/features/notebooks/notebook";
import { useRevealGuard } from "@/features/security/reveal-guard";
import { formatWhen } from "@/lib/format-age";
import { NoteConnections } from "./connections";
import { NoteProperties } from "./database";
import { historyRequested } from "./history";
import { InvoiceBar } from "./invoice-bar";
import { noteFlushers, noteHeadingInserters } from "./note-lifecycle";
import { NoteLook } from "./note-look";

type Props = {
	note: Artifact;
	/** The body the note opens with, read from its file. */
	body: string;
	/** The folder the note sits in, as the small line above the title. */
	folderName?: string;
};

/** A note's page: the kernel's editor, with the notebook's folder line, summary band and saving around it. */
export function NotePage({ note, body, folderName }: Props) {
	const { artifacts, updateBody, rename, remove, showName } = useArtifacts();
	const navigate = useNavigate();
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
				onAddHeadingReady={(add) => {
					if (add) noteHeadingInserters.set(note.id, add);
					else noteHeadingInserters.delete(note.id);
				}}
				body={body}
				referenceTargets={artifacts
					.filter((a) => a.kind === "file" && !a.sensitive)
					.map((a) => ({ id: a.id, name: a.name, text: a.text }))}
				onOpenNote={(id) => void navigate({ to: "/note/$id", params: { id } })}
				footer={<NoteConnections note={note} />}
				reloadKey={outside}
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
								<Text
									as="span"
									size="caption2"
									tone="tertiary"
									className="shrink-0 tabular-nums"
								>
									Updated {formatWhen(note.updatedAt, Date.now())}
								</Text>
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
				onDiscard={() => remove.mutate(note.id)}
			/>
		</>
	);
}
