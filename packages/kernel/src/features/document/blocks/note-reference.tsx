import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { LinkIcon } from "@passui/icons/link";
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

export type ReferenceTarget = { id: string; name: string; text: string };
export type ReferenceMode = "link" | "embed";
type Context = {
	notes: ReferenceTarget[];
	currentId: string;
	onOpen?: (id: string) => void;
};
export const NoteReferencesContext = createContext<Context>({
	notes: [],
	currentId: "",
});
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
			json.mode === "embed" ? "embed" : "link",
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
			this.__mode === "embed" ? "div" : "span",
		);
		if (this.__mode === "embed") node.dataset.noteBlock = "";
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
	if (!target)
		return (
			<span className="text-footnote text-label-tertiary">
				Unavailable note
			</span>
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
	const { notes, currentId } = useContext(NoteReferencesContext);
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
