import { FolderIcon } from "@passui/icons/folder";
import { Text } from "@passui/react/text";
import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import { TableKit } from "@tiptap/extension-table";
import { TaskItem } from "@tiptap/extension-task-item";
import { TaskList } from "@tiptap/extension-task-list";
import { type Editor, EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useRef } from "react";
import { bodyOf, documentOf } from "@/features/notebooks/note-document";
import { type Artifact, useArtifacts } from "@/features/notebooks/notebook";
import { WritingTools } from "@/features/notebooks/writing-tools";
import { formatWhen } from "@/lib/format-age";

const SAVE_DELAY = 400;

type Props = {
	note: Artifact;
	/** The folder the note sits in, as the small line above the title. */
	folderName?: string;
};

/**
 * The page of a note: its name in the serif and its blocks under it. The blocks
 * are one document (text, headings, lists, checks, tables, images) edited in
 * one place; the tools at the foot add more. It saves shortly after you stop
 * and at once when you leave.
 */
export function NoteEditor({ note, folderName }: Props) {
	// A new note gets a fresh editor, so nothing carries over.
	return <Page key={note.id} note={note} folderName={folderName} />;
}

function Page({ note, folderName }: Props) {
	const { updateBody } = useArtifacts();
	const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
	const editorRef = useRef<Editor | null>(null);
	const dirty = useRef(false);

	const flush = () => {
		clearTimeout(timer.current);
		const editor = editorRef.current;
		if (!(dirty.current && editor)) return;
		dirty.current = false;
		updateBody.mutate({ id: note.id, body: bodyOf(editor.getJSON()) });
	};

	const editor = useEditor({
		extensions: [
			StarterKit.configure({ link: { openOnClick: false } }),
			TaskList,
			TaskItem.configure({ nested: true }),
			TableKit.configure({ table: { resizable: false } }),
			Image.configure({ allowBase64: true }),
			Placeholder.configure({ placeholder: "Start writing" }),
		],
		content: documentOf(note.body),
		autofocus: "end",
		editorProps: {
			attributes: { class: "note-body", "aria-label": "Note text" },
		},
		onCreate: ({ editor }) => {
			editorRef.current = editor;
		},
		onUpdate: () => {
			dirty.current = true;
			clearTimeout(timer.current);
			timer.current = setTimeout(flush, SAVE_DELAY);
		},
		onBlur: flush,
	});

	return (
		<article className="mx-auto flex min-h-full w-full max-w-140 flex-col gap-5 px-6 pt-12 pb-5">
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
			<Text
				as="h2"
				size="large-title"
				weight="medium"
				className="font-serif tracking-tight text-ink"
			>
				{note.name}
			</Text>
			<EditorContent editor={editor} />
			{editor && <WritingTools editor={editor} />}
		</article>
	);
}
