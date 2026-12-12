import {
	$isMarkNode,
	$unwrapMarkNode,
	$wrapSelectionInMarkNode,
	MarkNode,
} from "@lexical/mark";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $findMatchingParent } from "@lexical/utils";
import { Button } from "@passui/react/button";
import { Text } from "@passui/react/text";
import {
	$getNearestNodeFromDOMNode,
	$getSelection,
	$isRangeSelection,
	$nodesOfType,
} from "lexical";
import { createContext, useContext, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { FloatingSurface } from "../../components/floating-surface";

export type CommentEntry = { text: string; at: number };
export type Comments = Record<string, CommentEntry>;

type Context = {
	comments: Comments;
	/** Keeps the words of a comment under its id. */
	add: (id: string, text: string) => void;
	/** Takes a comment off its words, whether or not it was ever saved. */
	resolve: (id: string) => void;
};
export const CommentsContext = createContext<Context>({
	comments: {},
	add: () => {},
	resolve: () => {},
});

const newId = () => Math.random().toString(36).slice(2, 10);

const when = (at: number) =>
	new Date(at).toLocaleString(undefined, {
		month: "short",
		day: "numeric",
		hour: "numeric",
		minute: "2-digit",
	});

/** Wraps the selected words in a comment mark and returns its id. */
export function $commentSelection(): string | null {
	const selection = $getSelection();
	if (!$isRangeSelection(selection) || selection.isCollapsed()) return null;
	const id = newId();
	$wrapSelectionInMarkNode(selection, selection.isBackward(), id);

	return id;
}

/** Clicking commented words opens the note left on them, with a way to resolve it. */
export function CommentPlugin() {
	const [editor] = useLexicalComposerContext();
	const { comments, resolve } = useContext(CommentsContext);
	const [open, setOpen] = useState<{ ids: string[]; box: DOMRect } | null>(
		null,
	);

	useEffect(() => {
		const click = (event: MouseEvent) => {
			const target = (event.target as Element | null)?.closest("mark");
			if (!target) {
				setOpen(null);
				return;
			}
			const ids = editor.read(() => {
				const node = $getNearestNodeFromDOMNode(target);
				const mark = node
					? ($findMatchingParent(node, $isMarkNode) ??
						($isMarkNode(node) ? node : null))
					: null;

				return mark instanceof MarkNode ? mark.getIDs() : [];
			});
			setOpen(ids.length ? { ids, box: target.getBoundingClientRect() } : null);
		};

		return editor.registerRootListener((root, previous) => {
			previous?.removeEventListener("click", click);
			root?.addEventListener("click", click);
		});
	}, [editor]);

	const shown = open?.ids.filter((id) => comments[id]) ?? [];
	if (!open || shown.length === 0) return null;

	return createPortal(
		<div
			data-floating-toolbar
			className="fixed z-50"
			style={{
				left: Math.min(
					Math.max(open.box.left + open.box.width / 2, 150),
					window.innerWidth - 150,
				),
				top: open.box.bottom + 8,
				translate: "-50% 0",
			}}
		>
			<FloatingSurface
				from="above"
				className="grid w-72 gap-2 rounded-xl p-3 font-sans"
			>
				{shown.map((id) => (
					<div key={id} className="grid gap-1">
						<Text as="p" size="footnote" className="whitespace-pre-wrap">
							{comments[id]?.text}
						</Text>
						<div className="flex items-center justify-between">
							<Text as="span" size="caption" tone="secondary">
								{when(comments[id]?.at ?? 0)}
							</Text>
							<Button
								size="xs"
								variant="secondary"
								onClick={() => {
									resolve(id);
									setOpen(null);
								}}
							>
								Resolve
							</Button>
						</div>
					</div>
				))}
			</FloatingSurface>
		</div>,
		document.body,
	);
}

/** Takes the mark with this id off its words; a resolved comment leaves the text as it was. */
export function $removeComment(id: string) {
	for (const mark of $nodesOfType(MarkNode)) {
		if (!mark.hasID(id)) continue;
		const ids = mark.getIDs();
		if (ids.length > 1) mark.setIDs(ids.filter((other) => other !== id));
		else $unwrapMarkNode(mark);
	}
}
