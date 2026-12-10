import { $isHeadingNode } from "@lexical/rich-text";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { cn } from "@passui/react/cn";
import {
	$getRoot,
	$getState,
	$setState,
	createCommand,
	DecoratorNode,
	type LexicalCommand,
	type SerializedLexicalNode,
} from "lexical";
import { type ReactNode, useEffect, useState } from "react";
import { collapsedState } from "./heading-fold-plugin";

export const INSERT_CONTENTS_COMMAND: LexicalCommand<void> = createCommand(
	"INSERT_CONTENTS_COMMAND",
);

/**
 * A table of contents: the note's headings as a short list you can press to
 * jump to one. It keeps nothing of its own, only its place in the note; the
 * list is read from the headings every time they change.
 */
export class ContentsNode extends DecoratorNode<ReactNode> {
	static getType() {
		return "contents";
	}

	static clone(node: ContentsNode) {
		return new ContentsNode(node.__key);
	}

	static importJSON(_json: SerializedLexicalNode) {
		return new ContentsNode();
	}

	exportJSON(): SerializedLexicalNode {
		return { type: "contents", version: 1 };
	}

	createDOM() {
		const element = document.createElement("div");
		element.setAttribute("data-note-block", "contents");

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

type Entry = { key: string; text: string; level: number };

function Contents() {
	const [editor] = useLexicalComposerContext();
	const [entries, setEntries] = useState<Entry[]>([]);

	useEffect(() => {
		const read = () =>
			editor.read(() => {
				const next: Entry[] = [];
				$getRoot()
					.getChildren()
					.forEach((child, index) => {
						// The first line is the note's name, not a section.
						if (index === 0 || !$isHeadingNode(child)) return;
						const text = child.getTextContent().trim();
						if (text)
							next.push({
								key: child.getKey(),
								text,
								level: Number(child.getTag().slice(1)),
							});
					});
				setEntries((old) =>
					old.length === next.length &&
					old.every(
						(e, i) =>
							e.key === next[i]?.key &&
							e.text === next[i]?.text &&
							e.level === next[i]?.level,
					)
						? old
						: next,
				);
			});
		read();

		return editor.registerUpdateListener(read);
	}, [editor]);

	const jump = (target: Entry) => {
		// A heading inside a fold is opened first, or there would be nothing to scroll to.
		editor.update(() => {
			let deepest = target.level;
			const children = $getRoot().getChildren();
			const at = children.findIndex((c) => c.getKey() === target.key);
			for (let i = at - 1; i >= 0; i--) {
				const child = children[i];
				if (!child || !$isHeadingNode(child)) continue;
				const level = Number(child.getTag().slice(1));
				if (level < deepest) {
					deepest = level;
					if ($getState(child, collapsedState) === true)
						$setState(child, collapsedState, false);
				}
			}
		});
		setTimeout(() => {
			editor
				.getElementByKey(target.key)
				?.scrollIntoView({ block: "start", behavior: "smooth" });
		}, 60);
	};

	const top = Math.min(...entries.map((e) => e.level));

	return (
		<nav
			aria-label="Contents"
			contentEditable={false}
			className="my-1 flex flex-col border-s-2 border-separator/70 ps-3 select-none"
		>
			{entries.length === 0 ? (
				<p className="py-1 text-footnote text-label-tertiary">
					Headings you add will be listed here.
				</p>
			) : (
				entries.map((entry) => (
					<button
						key={entry.key}
						type="button"
						onClick={() => jump(entry)}
						style={{ paddingInlineStart: `${(entry.level - top) * 1}rem` }}
						className={cn(
							"w-full truncate rounded-md py-0.5 pe-2 text-start text-callout text-label-secondary",
							"hover:text-accent-text",
						)}
					>
						{entry.text}
					</button>
				))
			)}
		</nav>
	);
}
