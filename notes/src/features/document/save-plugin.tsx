import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
	$createTextNode,
	$getRoot,
	$isElementNode,
	type EditorState,
} from "lexical";
import { useEffect, useRef } from "react";
import { nameOf, plainText, UNTITLED } from "@/features/document/document";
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

/**
 * Keeps the note in step with the editor, with no UI of its own: saves the
 * document shortly after you stop typing and when you leave, renames the note
 * to its first line, follows a rename made in the sidebar, and drops a note
 * with no words when you leave it.
 */
export function SavePlugin({ note }: { note: Artifact }) {
	const [editor] = useLexicalComposerContext();
	const { updateBody, rename, remove } = useArtifacts();
	const latest = useRef({ note, updateBody, rename, remove });
	latest.current = { note, updateBody, rename, remove };
	// The name the note last had, so a change from either side is noticed.
	const lastName = useRef(note.name);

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
			// The first line with words in it is the note's name.
			const name = nameOf(body);
			if (name !== lastName.current) {
				lastName.current = name;
				rename.mutate({ ...note, name });
			}
		};

		const stop = editor.registerUpdateListener(
			({ dirtyElements, dirtyLeaves, tags }) => {
				if (dirtyElements.size === 0 && dirtyLeaves.size === 0) return;
				if (tags.has("external-name")) return;
				dirty = true;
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
