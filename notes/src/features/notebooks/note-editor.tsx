import { Text } from "@passui/react/text";
import { Textarea } from "@passui/react/textarea";
import { useRef } from "react";
import { type Artifact, useArtifacts } from "@/features/notebooks/notebook";

const SAVE_DELAY = 400;

type Props = { note: Artifact };

/**
 * The page of a note: its name in the serif and the text under it. Plain text
 * for now, saved shortly after you stop typing and at once when you leave it.
 * The block editor replaces the text box later.
 */
export function NoteEditor({ note }: Props) {
	const { updateBody } = useArtifacts();
	const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
	const unsaved = useRef<string | null>(null);

	const flush = () => {
		clearTimeout(timer.current);
		if (unsaved.current === null) return;
		updateBody.mutate({ id: note.id, body: unsaved.current });
		unsaved.current = null;
	};

	return (
		<article className="mx-auto w-full max-w-2xl px-8 py-6 2xl:max-w-3xl">
			<Text as="h2" size="title" weight="medium" className="font-serif">
				{note.name}
			</Text>
			<Textarea
				// A new note gets a fresh box, so text never carries over.
				key={note.id}
				aria-label="Note text"
				placeholder="Start writing"
				defaultValue={note.body}
				autoFocus
				onChange={(event) => {
					unsaved.current = event.target.value;
					clearTimeout(timer.current);
					timer.current = setTimeout(flush, SAVE_DELAY);
				}}
				onBlur={flush}
				className="mt-3 min-h-64 resize-none border-0 bg-transparent px-0 font-serif text-xl/8 shadow-none outline-none"
			/>
		</article>
	);
}
