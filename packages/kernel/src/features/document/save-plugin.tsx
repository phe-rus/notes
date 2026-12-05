import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
	$createTextNode,
	$getRoot,
	$isElementNode,
	type EditorState,
} from "lexical";
import { useEffect, useRef } from "react";
import { plainText, UNTITLED } from "./document";

/** What the page tells its host: the host decides where a note is kept. */
export type NoteSaving = {
	/** The document as saved JSON, with its plain text for search. */
	onSave: (body: string, text: string) => void;
	/** The first line became the note's name; write it down. */
	onRename: (name: string) => void;
	/** The name as typed, shown elsewhere ahead of the write. */
	onShowName: (name: string) => void;
	/** The note was left with no words. */
	onDiscard: () => void;
};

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
export function SavePlugin({
	id,
	name,
	...saving
}: { id: string; name: string } & NoteSaving) {
	const [editor] = useLexicalComposerContext();
	const latest = useRef(saving);
	latest.current = saving;
	// The name the note last showed, so a change from either side is noticed,
	// and the one last written, so the write goes only when it differs.
	const lastName = useRef(name);
	const savedName = useRef(name);

	useEffect(() => {
		let timer: ReturnType<typeof setTimeout> | undefined;
		let dirty = false;

		const flush = (state: EditorState) => {
			clearTimeout(timer);
			if (!dirty) return;
			dirty = false;
			const body = JSON.stringify(state.toJSON());
			latest.current.onSave(body, plainText(body));
			const next = liveName(state);
			if (next !== savedName.current) {
				savedName.current = next;
				latest.current.onRename(next);
			}
		};

		const stop = editor.registerUpdateListener(
			({ dirtyElements, dirtyLeaves, tags }) => {
				if (dirtyElements.size === 0 && dirtyLeaves.size === 0) return;
				if (tags.has("external-name")) return;
				dirty = true;
				// The name follows the Title on every edit, ahead of the write.
				const next = liveName(editor.getEditorState());
				if (next !== lastName.current) {
					lastName.current = next;
					latest.current.onShowName(next);
				}
				clearTimeout(timer);
				timer = setTimeout(() => flush(editor.getEditorState()), SAVE_DELAY);
			},
		);
		const root = editor.getRootElement();
		const onBlur = () => flush(editor.getEditorState());
		root?.addEventListener("blur", onBlur);

		return () => {
			stop();
			root?.removeEventListener("blur", onBlur);
			flush(editor.getEditorState());
			// You can start a note and walk away: with no words it is gone. The
			// pause lets a development remount cancel the drop.
			setTimeout(() => {
				if (editor.getEditorState().read($isBlank)) {
					latest.current.onDiscard();
				}
			}, 0);
		};
	}, [editor]);

	// A rename from the sidebar rewrites the first line too.
	useEffect(() => {
		if (name === lastName.current) return;
		lastName.current = name;
		savedName.current = name;
		editor.update(
			() => {
				const first = $getRoot()
					.getChildren()
					.find((block) => block.getTextContent().trim());
				if (!$isElementNode(first)) return;
				first.clear();
				if (name !== UNTITLED) first.append($createTextNode(name));
			},
			{ tag: ["external-name", "history-merge"] },
		);
	}, [editor, name]);

	return null;
}
