import { FolderIcon } from "@passui/icons/folder";
import { Text } from "@passui/react/text";
import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import { TableKit } from "@tiptap/extension-table";
import { TaskItem } from "@tiptap/extension-task-item";
import { TaskList } from "@tiptap/extension-task-list";
import { type Editor, EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useRef, useState } from "react";
import { bodyOf, documentOf } from "@/features/notebooks/note-document";
import { type Artifact, useArtifacts } from "@/features/notebooks/notebook";
import {
	matchSlash,
	type SlashCommand,
} from "@/features/notebooks/slash-commands";
import { SlashMenu } from "@/features/notebooks/slash-menu";
import { TagHighlight } from "@/features/notebooks/tag-highlight";
import { WritingTools } from "@/features/notebooks/writing-tools";
import { formatWhen } from "@/lib/format-age";

const SAVE_DELAY = 400;

type Slash = { query: string; from: number; to: number; x: number; y: number };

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
	const [slash, setSlash] = useState<Slash | null>(null);
	const [active, setActive] = useState(0);
	// The key handler lives inside the editor, so it reads the menu through refs.
	const menu = useRef<{
		items: SlashCommand[];
		active: number;
		slash: Slash | null;
	}>({
		items: [],
		active: 0,
		slash: null,
	});

	const flush = () => {
		clearTimeout(timer.current);
		const editor = editorRef.current;
		if (!(dirty.current && editor)) return;
		dirty.current = false;
		updateBody.mutate({ id: note.id, body: bodyOf(editor.getJSON()) });
	};

	const show = (next: Slash | null) => {
		const same = next?.query === menu.current.slash?.query;
		menu.current.slash = next;
		menu.current.items = next ? matchSlash(next.query) : [];
		if (!same) {
			menu.current.active = 0;
			setActive(0);
		}
		setSlash(next);
	};

	const pick = (index: number) => {
		const count = menu.current.items.length;
		if (count === 0) return;
		menu.current.active = (index + count) % count;
		setActive(menu.current.active);
	};

	/** Swaps the typed "/…" for the chosen block. */
	const run = (item: SlashCommand | undefined) => {
		const at = menu.current.slash;
		const editor = editorRef.current;
		if (!(item && at && editor)) return;
		editor.chain().focus().deleteRange({ from: at.from, to: at.to }).run();
		item.run(editor);
		show(null);
	};

	/** Opens the menu when the line holds only "/" and a few letters. */
	const readSlash = (editor: Editor) => {
		const { $from, empty } = editor.state.selection;
		const line = $from.parent;
		const typed = line.textBetween(0, $from.parentOffset, undefined, "￼");
		const found =
			empty && line.type.name === "paragraph"
				? /^\/([\p{L}\p{N} ]*)$/u.exec(typed)
				: null;
		if (!found || matchSlash(found[1]).length === 0) return show(null);
		const to = $from.pos;
		const caret = editor.view.coordsAtPos(to);
		show({
			query: found[1],
			from: to - found[0].length,
			to,
			x: caret.left,
			y: caret.bottom,
		});
	};

	const editor = useEditor({
		extensions: [
			StarterKit.configure({ link: { openOnClick: false } }),
			TaskList,
			TaskItem.configure({ nested: true }),
			TableKit.configure({ table: { resizable: false } }),
			Image.configure({ allowBase64: true }),
			TagHighlight,
			Placeholder.configure({ placeholder: "Start writing" }),
		],
		content: documentOf(note.body),
		autofocus: "end",
		editorProps: {
			attributes: { class: "note-body", "aria-label": "Note text" },
			handleKeyDown: (_view, event) => {
				const { items, active, slash } = menu.current;
				if (!slash || items.length === 0) return false;
				if (event.key === "ArrowDown" || event.key === "ArrowUp") {
					const step = event.key === "ArrowDown" ? 1 : items.length - 1;
					pick(active + step);
					return true;
				}
				if (event.key === "Enter" || event.key === "Tab") {
					run(items[active]);
					return true;
				}
				if (event.key === "Escape") {
					show(null);
					return true;
				}
				return false;
			},
		},
		onCreate: ({ editor }) => {
			editorRef.current = editor;
		},
		onUpdate: ({ editor }) => {
			readSlash(editor);
			dirty.current = true;
			clearTimeout(timer.current);
			timer.current = setTimeout(flush, SAVE_DELAY);
		},
		onSelectionUpdate: ({ editor }) => readSlash(editor),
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
			{slash && (
				<SlashMenu
					items={menu.current.items}
					active={active}
					x={slash.x}
					y={slash.y}
					onPick={run}
					onHover={pick}
				/>
			)}
			{editor && <WritingTools editor={editor} />}
		</article>
	);
}
