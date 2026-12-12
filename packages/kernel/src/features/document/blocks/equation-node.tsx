import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { Text } from "@passui/react/text";
import katex from "katex";
import {
	$getNodeByKey,
	createCommand,
	DecoratorNode,
	type LexicalCommand,
	type LexicalNode,
	type NodeKey,
	type SerializedLexicalNode,
	type Spread,
} from "lexical";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";

type SerializedEquationNode = Spread<{ latex: string }, SerializedLexicalNode>;

export const INSERT_EQUATION_COMMAND: LexicalCommand<void> = createCommand(
	"INSERT_EQUATION_COMMAND",
);

/** The formula as markup, or the reason it can't be drawn. Nothing it says can run: links and macros that reach out are off. */
function draw(latex: string): { html: string; error: boolean } {
	try {
		return {
			html: katex.renderToString(latex, {
				displayMode: true,
				throwOnError: true,
				trust: false,
				strict: "ignore",
				output: "htmlAndMathml",
			}),
			error: false,
		};
	} catch (cause) {
		return {
			html:
				cause instanceof Error
					? cause.message.replace(/^KaTeX parse error: /, "")
					: "",
			error: true,
		};
	}
}

function Equation({ nodeKey, latex }: { nodeKey: NodeKey; latex: string }) {
	const [editor] = useLexicalComposerContext();
	const [editing, setEditing] = useState(latex === "");
	const [draft, setDraft] = useState(latex);
	const field = useRef<HTMLTextAreaElement>(null);
	const shown = useMemo(
		() => draw(editing ? draft : latex),
		[draft, latex, editing],
	);
	useEffect(() => {
		if (editing) field.current?.focus();
	}, [editing]);

	const save = () => {
		setEditing(false);
		editor.update(() => {
			const node = $getNodeByKey(nodeKey);
			if (node instanceof EquationNode) node.setLatex(draft.trim());
		});
	};

	return (
		<div
			contentEditable={false}
			className="group/equation my-2 rounded-lg font-sans select-none"
		>
			{editing ? (
				<div className="grid gap-2 rounded-xl bg-fill p-2">
					<textarea
						ref={field}
						aria-label="Equation, written in LaTeX"
						value={draft}
						rows={2}
						spellCheck={false}
						placeholder="E = mc^2    \frac{a}{b}    \sum_{i=1}^{n} i"
						onChange={(event) => setDraft(event.target.value)}
						onBlur={save}
						onKeyDown={(event) => {
							if (
								event.key === "Escape" ||
								(event.key === "Enter" && (event.metaKey || event.ctrlKey))
							) {
								event.preventDefault();
								save();
							}
						}}
						className="w-full resize-none rounded-lg bg-paper px-3 py-2 font-mono text-footnote text-label outline-none"
					/>
					{draft.trim() !== "" &&
						(shown.error ? (
							<Text as="p" size="caption" tone="danger" className="px-1">
								{shown.html}
							</Text>
						) : (
							<div
								className="overflow-x-auto px-1 text-label"
								// biome-ignore lint/security/noDangerouslySetInnerHtml: KaTeX's own output with trust off
								dangerouslySetInnerHTML={{ __html: shown.html }}
							/>
						))}
				</div>
			) : latex === "" ? (
				<button
					type="button"
					onClick={() => setEditing(true)}
					className="w-full rounded-md border border-dashed border-separator py-6 text-footnote text-label-secondary"
				>
					Add an equation
				</button>
			) : (
				<button
					type="button"
					aria-label="Edit the equation"
					onClick={() => {
						setDraft(latex);
						setEditing(true);
					}}
					className="block w-full cursor-text overflow-x-auto rounded-lg py-1 text-label transition-colors hover:bg-fill/60"
				>
					{shown.error ? (
						<span className="text-footnote text-danger">{shown.html}</span>
					) : (
						<span
							// biome-ignore lint/security/noDangerouslySetInnerHtml: KaTeX's own output with trust off
							dangerouslySetInnerHTML={{ __html: shown.html }}
						/>
					)}
				</button>
			)}
		</div>
	);
}

/** A formula on its own line, written in LaTeX and drawn as it is printed; it keeps only the text of the formula. */
export class EquationNode extends DecoratorNode<ReactNode> {
	__latex: string;

	static getType() {
		return "equation";
	}

	static clone(node: EquationNode) {
		return new EquationNode(node.__latex, node.__key);
	}

	static importJSON(json: SerializedEquationNode) {
		return new EquationNode(json.latex ?? "");
	}

	constructor(latex = "", key?: NodeKey) {
		super(key);
		this.__latex = latex;
	}

	exportJSON(): SerializedEquationNode {
		return { type: "equation", version: 1, latex: this.__latex };
	}

	createDOM() {
		return document.createElement("div");
	}

	updateDOM() {
		return false;
	}

	isInline() {
		return false;
	}

	getTextContent() {
		return this.__latex;
	}

	setLatex(latex: string) {
		const writable = this.getWritable();
		writable.__latex = latex;

		return writable;
	}

	decorate() {
		return <Equation nodeKey={this.getKey()} latex={this.__latex} />;
	}
}

export function $isEquationNode(
	node: LexicalNode | null | undefined,
): node is EquationNode {
	return node instanceof EquationNode;
}
