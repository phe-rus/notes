import { FolderIcon } from "@passui/icons/folder";
import { Text } from "@passui/react/text";
import { Textarea } from "@passui/react/textarea";
import { useRef } from "react";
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
 * The page of a note: its name in the serif and the text under it. Plain text
 * for now, saved shortly after you stop typing and at once when you leave it.
 * The block editor replaces the text box later.
 */
export function NoteEditor({ note, folderName }: Props) {
	const { updateBody } = useArtifacts();
	const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
	const unsaved = useRef<string | null>(null);
	const box = useRef<HTMLTextAreaElement>(null);

	const flush = () => {
		clearTimeout(timer.current);
		if (unsaved.current === null) return;
		updateBody.mutate({ id: note.id, body: unsaved.current });
		unsaved.current = null;
	};

	const queue = (text: string) => {
		unsaved.current = text;
		clearTimeout(timer.current);
		timer.current = setTimeout(flush, SAVE_DELAY);
	};

	/** Starts a to-do line: at the caret, on a fresh line if the caret is mid-line. */
	const addChecklist = () => {
		const el = box.current;
		if (!el) return;
		const at = el.selectionStart;
		const lineStart = el.value.lastIndexOf("\n", at - 1) + 1;
		const mark = at === lineStart ? "☐ " : "\n☐ ";
		el.setRangeText(mark, at, el.selectionEnd, "end");
		el.focus();
		queue(el.value);
	};

	return (
		<article className="mx-auto flex w-full max-w-140 flex-col gap-5 px-6 pt-12 pb-5">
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
			<Textarea
				// A new note gets a fresh box, so text never carries over.
				key={note.id}
				aria-label="Note text"
				placeholder="Start writing"
				defaultValue={note.body}
				autoFocus
				ref={box}
				onChange={(event) => queue(event.target.value)}
				onBlur={flush}
				className="field-sizing-content min-h-48 resize-none bg-transparent! p-0! font-serif text-title3 leading-8 text-ink shadow-none! outline-none hover:shadow-none! focus:bg-transparent! focus:shadow-none!"
			/>
			<WritingTools onChecklist={addChecklist} />
		</article>
	);
}
