import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { LinkIcon } from "@passui/icons/link";
import { NoteIcon } from "@passui/icons/note";
import { Button } from "@passui/react/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@passui/react/dialog";
import { SearchField } from "@passui/react/search-field";
import { Text } from "@passui/react/text";
import {
	$createParagraphNode,
	$getRoot,
	$getSelection,
	$isRangeSelection,
	$setSelection,
	type BaseSelection,
	COMMAND_PRIORITY_EDITOR,
	createCommand,
	DecoratorNode,
	type NodeKey,
	type SerializedLexicalNode,
	type Spread,
} from "lexical";
import {
	createContext,
	type ReactNode,
	useContext,
	useEffect,
	useRef,
	useState,
} from "react";

export type ReferenceTarget = {
	id: string;
	name: string;
	text: string;
	/** The note or folder it sits in; a sub-note block shows only while its note is still inside this one. */
	parentId?: string | null;
};
/** A page block is a sub-note: the note's own row in the body, placed wherever the author wants it. */
export type ReferenceMode = "link" | "embed" | "page";
type Context = {
	notes: ReferenceTarget[];
	currentId: string;
	onOpen?: (id: string) => void;
	/** Makes a new note inside this one and gives its id. */
	onCreate?: () => Promise<string | null>;
};
export const NoteReferencesContext = createContext<Context>({
	notes: [],
	currentId: "",
});
export const INSERT_SUBNOTE_COMMAND = createCommand<void>(
	"INSERT_SUBNOTE_COMMAND",
);
export const OPEN_NOTE_REFERENCE_COMMAND = createCommand<ReferenceMode>(
	"OPEN_NOTE_REFERENCE_COMMAND",
);
type SerializedReference = Spread<
	{ targetId: string; mode: ReferenceMode },
	SerializedLexicalNode
>;

export class NoteReferenceNode extends DecoratorNode<ReactNode> {
	__targetId: string;
	__mode: ReferenceMode;
	static getType() {
		return "note-reference";
	}
	static clone(node: NoteReferenceNode) {
		return new NoteReferenceNode(node.__targetId, node.__mode, node.__key);
	}
	static importJSON(json: SerializedReference) {
		return new NoteReferenceNode(
			json.targetId,
			json.mode === "embed" || json.mode === "page" ? json.mode : "link",
		);
	}
	constructor(targetId: string, mode: ReferenceMode = "link", key?: NodeKey) {
		super(key);
		this.__targetId = targetId;
		this.__mode = mode;
	}
	exportJSON(): SerializedReference {
		return {
			type: "note-reference",
			version: 1,
			targetId: this.__targetId,
			mode: this.__mode,
		};
	}
	createDOM() {
		const node = document.createElement(
			this.__mode === "link" ? "span" : "div",
		);
		if (this.__mode !== "link") node.dataset.noteBlock = "";
		// Sub-notes sit flush like a list: half the page's gap is taken back on each side.
		if (this.__mode === "page")
			node.style.marginBlock = "calc(var(--gap) * -0.5)";
		return node;
	}
	updateDOM() {
		return false;
	}
	isInline() {
		return this.__mode === "link";
	}
	getTextContent() {
		return "";
	}
	decorate() {
		return <Reference targetId={this.__targetId} mode={this.__mode} />;
	}
}

function Reference({
	targetId,
	mode,
}: {
	targetId: string;
	mode: ReferenceMode;
}) {
	const { notes, onOpen, currentId } = useContext(NoteReferencesContext);
	const target = notes.find((note) => note.id === targetId);
	// A sub-note that was deleted leaves no trace on the page.
	if (mode === "page" && (!target || target.parentId !== currentId))
		return null;
	if (!target)
		return (
			<span className="text-footnote text-label-tertiary">
				Unavailable note
			</span>
		);
	if (mode === "page")
		return (
			<Button
				variant="ghost"
				data-not-typeset
				className="m-0! h-7! min-h-0! w-full justify-start! gap-2! rounded-sm! px-0.5! py-0! text-start text-[1rem]! font-normal! leading-7! text-label! hover:bg-fill/40!"
				onClick={() => onOpen?.(target.id)}
			>
				<NoteIcon className="size-[1.125rem] shrink-0 text-label-secondary" />
				<span className="truncate underline decoration-label/20 underline-offset-4">
					{target.name}
				</span>
			</Button>
		);
	if (mode === "link")
		return (
			<Button
				variant="ghost"
				size="sm"
				className="inline-flex! h-auto! rounded-md! px-1! align-baseline! text-accent-text!"
				onClick={() => onOpen?.(target.id)}
			>
				<LinkIcon className="size-3.5" />
				{target.name}
			</Button>
		);
	return (
		<div
			data-not-typeset
			className="my-1 rounded-lg border border-separator/50 bg-fill/20 px-3 py-2"
		>
			<Button
				variant="ghost"
				size="sm"
				className="h-auto! justify-start! rounded-md! px-0! text-accent-text!"
				onClick={() => onOpen?.(target.id)}
			>
				<LinkIcon className="size-3.5" />
				{target.name}
			</Button>
			<Text
				as="p"
				size="footnote"
				tone="secondary"
				className="m-0! mt-1! whitespace-pre-line text-start leading-snug! line-clamp-5"
			>
				{target.id === currentId
					? "This note"
					: target.text
							.split("\n")
							.slice(1)
							.map((line) => line.trim().replace(/^#{1,3}\s+/, ""))
							.filter(Boolean)
							.join("\n")
							.slice(0, 240) || "Open this note to read more."}
			</Text>
		</div>
	);
}

export function NoteReferencePlugin() {
	const [editor] = useLexicalComposerContext();
	const { notes, currentId, onCreate } = useContext(NoteReferencesContext);
	const [mode, setMode] = useState<ReferenceMode | null>(null);
	const [query, setQuery] = useState("");
	const selection = useRef<BaseSelection | null>(null);
	useEffect(
		() =>
			editor.registerCommand(
				OPEN_NOTE_REFERENCE_COMMAND,
				(mode) => {
					selection.current = $getSelection()?.clone() ?? null;
					setQuery("");
					setMode(mode);
					return true;
				},
				COMMAND_PRIORITY_EDITOR,
			),
		[editor],
	);
	useEffect(
		() =>
			editor.registerCommand(
				INSERT_SUBNOTE_COMMAND,
				() => {
					const where = $getSelection()?.clone() ?? null;
					void onCreate?.().then((id) => {
						if (!id) return;
						editor.update(() => {
							$setSelection(where);
							const node = new NoteReferenceNode(id, "page");
							const selected = $getSelection();
							const top = $isRangeSelection(selected)
								? selected.anchor.getNode().getTopLevelElement()
								: null;
							if (top) top.insertAfter(node);
							else $getRoot().append(node);
						});
					});
					return true;
				},
				COMMAND_PRIORITY_EDITOR,
			),
		[editor, onCreate],
	);
	const insert = (targetId: string) => {
		editor.update(() => {
			$setSelection(selection.current);
			const node = new NoteReferenceNode(targetId, mode ?? "link");
			const selected = $getSelection();
			if (mode === "link" && $isRangeSelection(selected))
				selected.insertNodes([node]);
			else {
				const top = $isRangeSelection(selected)
					? selected.anchor.getNode().getTopLevelElement()
					: null;
				if (top) top.insertAfter(node);
				else $getRoot().append(node);
				const after = $createParagraphNode();
				node.insertAfter(after);
				after.selectStart();
			}
		});
		setMode(null);
	};
	const matches = notes.filter(
		(note) =>
			note.id !== currentId &&
			note.name.toLowerCase().includes(query.toLowerCase()),
	);
	return (
		<Dialog
			open={mode !== null}
			onOpenChange={({ open }) => {
				if (!open) setMode(null);
			}}
		>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>
						{mode === "embed" ? "Embed a note" : "Link to a note"}
					</DialogTitle>
					<DialogDescription>
						{mode === "embed"
							? "A compact preview that follows the original note."
							: "The link keeps working when its note is renamed."}
					</DialogDescription>
				</DialogHeader>
				<SearchField
					aria-label="Find a note to connect"
					placeholder="Find a note…"
					value={query}
					onChange={(e) => setQuery(e.target.value)}
				/>
				<div className="flex max-h-72 flex-col gap-1 overflow-y-auto">
					{matches.slice(0, 100).map((note) => (
						<Button
							key={note.id}
							variant="ghost"
							className="justify-start! rounded-md!"
							onClick={() => insert(note.id)}
						>
							{note.name}
						</Button>
					))}
					{matches.length === 0 && (
						<Text tone="secondary">No matching notes.</Text>
					)}
				</div>
				<Button size="sm" variant="ghost" onClick={() => setMode(null)}>
					Cancel
				</Button>
			</DialogContent>
		</Dialog>
	);
}
