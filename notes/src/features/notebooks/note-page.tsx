import { NoteEditor } from "@notables/kernel/document";
import { FolderIcon } from "@passui/icons/folder";
import { Text } from "@passui/react/text";
import { useNavigate } from "@tanstack/react-router";
import { useSelector } from "@tanstack/react-store";
import { externalEdits } from "@/features/notebooks/external";
import { NoteSummary } from "@/features/notebooks/note-summary";
import { type Artifact, useArtifacts } from "@/features/notebooks/notebook";
import { formatWhen } from "@/lib/format-age";

type Props = {
	note: Artifact;
	/** The body the note opens with, read from its file. */
	body: string;
	/** The folder the note sits in, as the small line above the title. */
	folderName?: string;
};

/** A note's page: the kernel's editor, with the notebook's folder line, summary band and saving around it. */
export function NotePage({ note, body, folderName }: Props) {
	const { updateBody, rename, remove, showName } = useArtifacts();
	const navigate = useNavigate();
	// An edit made outside the app gives the page a fresh editor, so it shows the new text.
	const outside = useSelector(externalEdits);

	return (
		<NoteEditor
			id={note.id}
			name={note.name}
			body={body}
			reloadKey={outside}
			header={
				<>
					{folderName && (
						<span className="flex items-center gap-1.5">
							<FolderIcon
								className="size-3.5 fill-accent text-accent"
								aria-hidden
							/>
							<Text as="span" size="footnote" tone="secondary">
								{folderName} · {formatWhen(note.updatedAt, Date.now())}
							</Text>
						</span>
					)}
					<NoteSummary note={note} />
				</>
			}
			onOpenTag={(tag) => void navigate({ to: "/tag/$tag", params: { tag } })}
			onSave={(text, plain) =>
				updateBody.mutate({ id: note.id, body: text, text: plain })
			}
			onRename={(name) => rename.mutate({ ...note, name })}
			onShowName={(name) => void showName(note.id, name)}
			onDiscard={() => remove.mutate(note.id)}
		/>
	);
}
