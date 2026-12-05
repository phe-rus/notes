import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
	$createTextNode,
	$getRoot,
	$isElementNode,
	type EditorState,
} from "lexical";
import { useEffect, useRef } from "react";
import { plainText, UNTITLED } from "@/features/document/document";
import { type Artifact, useArtifacts } from "@/features/notebooks/notebook";

const SAVE_DELAY = 400;

/** Nothing typed, no image or table: only the empty lines a new note starts with. */
function $isBlank() {
	const blocks = $getRoot().getChildren();
	if ($getRoot().getTextContent().trim() || blocks.length > 2) return false;

	return blocks.every(
		(block) => block.getType() === "paragraph" || block.getType() === "heading",
	);
}

/** Apple Notes style: the first line with words in it is the note's name. */
function liveName(state: EditorState) {
	return state.read(() => {
		for (const block of $getRoot().getChildren()) {
			const line = block.getTextContent().replace(/\n+/g, " ").trim();
			if (line) return line.slice(0, 120);
		}

		return UNTITLED;
	});
}

/**
 * Keeps the note in step with the editor, with no UI of its own: saves the
 * document shortly after you stop typing and when you leave, renames the note
 * to its first line, follows a rename made in the sidebar, and drops a note
 * with no words when you leave it.
 */
export function SavePlugin({ note }: { note: Artifact }) {
	const [editor] = useLexicalComposerContext();
	const { updateBody, rename, remove, showName } = useArtifacts();
	const latest = useRef({ note, updateBody, rename, remove, showName });
	latest.current = { note, updateBody, rename, remove, showName };
	// The name the note last showed, so a change from either side is noticed,
	// and the one last written, so the write goes only when it differs.
	const lastName = useRef(note.name);
	const savedName = useRef(note.name);

	useEffect(() => {
		let timer: ReturnType<typeof setTimeout> | undefined;
		let dirty = false;

		const flush = (state: EditorState) => {
			clearTimeout(timer);
			if (!dirty) return;
			dirty = false;
			const { note, updateBody, rename } = latest.current;
			const body = JSON.stringify(state.toJSON());
			updateBody.mutate({ id: note.id, body, text: plainText(body) });
			const name = liveName(state);
			if (name !== savedName.current) {
				savedName.current = name;
				rename.mutate({ ...note, name });
			}
		};

		const stop = editor.registerUpdateListener(
			({ dirtyElements, dirtyLeaves, tags }) => {
				if (dirtyElements.size === 0 && dirtyLeaves.size === 0) return;
				if (tags.has("external-name")) return;
				dirty = true;
				// The name follows the Title on every edit, ahead of the write.
				const name = liveName(editor.getEditorState());
				if (name !== lastName.current) {
					lastName.current = name;
					void latest.current.showName(latest.current.note.id, name);
				}
				clearTimeout(timer);
				timer = setTimeout(() => flush(editor.getEditorState()), SAVE_DELAY);
			},
		);
		const root = editor.getRootElement();
		const onBlur = () => flush(editor.getEditorState());
		root?.addEventListener("blur", onBlur);
		const id = latest.current.note.id;

		return () => {
			stop();
			root?.removeEventListener("blur", onBlur);
			flush(editor.getEditorState());
			// You can start a note and walk away: with no words it is gone. The
			// pause lets a development remount cancel the drop.
			setTimeout(() => {
				if (editor.getEditorState().read($isBlank)) {
					latest.current.remove.mutate(id);
				}
			}, 0);
		};
	}, [editor]);

	// A rename from the sidebar rewrites the first line too.
	useEffect(() => {
		if (note.name === lastName.current) return;
		lastName.current = note.name;
		savedName.current = note.name;
		editor.update(
			() => {
				const first = $getRoot()
					.getChildren()
					.find((block) => block.getTextContent().trim());
				if (!$isElementNode(first)) return;
				first.clear();
				if (note.name !== UNTITLED) first.append($createTextNode(note.name));
			},
			{ tag: ["external-name", "history-merge"] },
		);
	}, [editor, note.name]);

	return null;
}
