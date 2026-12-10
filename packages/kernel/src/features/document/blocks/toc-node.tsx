import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $isHeadingNode } from "@lexical/rich-text";
import {
	$getRoot,
	createCommand,
	DecoratorNode,
	type LexicalCommand,
	type LexicalNode,
	type NodeKey,
	type SerializedLexicalNode,
} from "lexical";
import { type ReactNode, useEffect, useState } from "react";

export const INSERT_TOC_COMMAND: LexicalCommand<void> =
	createCommand("INSERT_TOC_COMMAND");

type Entry = { key: string; text: string; level: number };

/** The headings of the note, read again whenever it changes. */
function Contents() {
	const [editor] = useLexicalComposerContext();
	const [entries, setEntries] = useState<Entry[]>([]);

	useEffect(() => {
		const read = () =>
			editor.getEditorState().read(() => {
				const next: Entry[] = [];
				for (const node of $getRoot().getChildren()) {
					if (!$isHeadingNode(node)) continue;
					const text = node.getTextContent().trim();
					if (text)
						next.push({
							key: node.getKey(),
							text,
							level: Number(node.getTag().slice(1)),
						});
				}
				// The title (a lone first level-one heading) is not part of its own contents.
				if (next[0]?.level === 1) next.shift();
				setEntries((now) =>
					JSON.stringify(now) === JSON.stringify(next) ? now : next,
				);
			});
		read();

		return editor.registerUpdateListener(read);
	}, [editor]);

	const base = Math.min(...entries.map((entry) => entry.level), 6);

	return (
		<nav
			aria-label="Contents"
			contentEditable={false}
			className="my-3 flex flex-col gap-0.5 rounded-xl bg-fill/60 px-4 py-2.5 font-sans"
		>
			<span className="mb-1 text-[12px] leading-5 font-semibold tracking-wide text-label-tertiary">
				Contents
			</span>
			{entries.length === 0 && (
				<span className="text-[14px] leading-6 text-label-tertiary">
					Headings you add will be listed here.
				</span>
			)}
			{entries.map((entry) => (
				<button
					key={entry.key}
					type="button"
					onClick={() =>
						editor
							.getElementByKey(entry.key)
							?.scrollIntoView({ block: "start", behavior: "smooth" })
					}
					style={{ paddingInlineStart: `${(entry.level - base) * 14}px` }}
					className="w-fit max-w-full truncate text-left text-[15px] leading-6 text-label-secondary underline-offset-2 hover:text-label hover:underline"
				>
					{entry.text}
				</button>
			))}
		</nav>
	);
}

/** A live list of the note's headings; each one jumps to its place. */
export class TocNode extends DecoratorNode<ReactNode> {
	static getType() {
		return "toc";
	}
	static clone(node: TocNode) {
		return new TocNode(node.__key);
	}
	static importJSON() {
		return new TocNode();
	}
	constructor(key?: NodeKey) {
		super(key);
	}
	exportJSON(): SerializedLexicalNode {
		return { type: "toc", version: 1 };
	}
	createDOM() {
		const element = document.createElement("div");
		element.className = "min-w-0";
		element.dataset.noteBlock = "toc";

		return element;
	}
	updateDOM() {
		return false;
	}
	isInline() {
		return false;
	}
	getTextContent() {
		return "";
	}
	decorate() {
		return <Contents />;
	}
}

export const $isTocNode = (
	node: LexicalNode | null | undefined,
): node is TocNode => node instanceof TocNode;
