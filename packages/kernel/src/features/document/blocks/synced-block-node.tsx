import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { ContentEditable } from "@lexical/react/LexicalContentEditable";
import { LexicalErrorBoundary } from "@lexical/react/LexicalErrorBoundary";
import { ListPlugin } from "@lexical/react/LexicalListPlugin";
import { LexicalNestedComposer } from "@lexical/react/LexicalNestedComposer";
import { RichTextPlugin } from "@lexical/react/LexicalRichTextPlugin";
import { NoteIcon } from "@passui/icons/note";
import { TrashIcon } from "@passui/icons/trash";
import { Button } from "@passui/react/button";
import { SearchField } from "@passui/react/search-field";
import { Text } from "@passui/react/text";
import {
	$createParagraphNode,
	$getNodeByKey,
	$getRoot,
	createCommand,
	createEditor,
	DecoratorNode,
	type LexicalCommand,
	type LexicalEditor,
	type LexicalNode,
	type NodeKey,
	type SerializedLexicalNode,
	type Spread,
} from "lexical";
import {
	createContext,
	type ReactNode,
	useContext,
	useEffect,
	useMemo,
	useState,
} from "react";
import { plainText } from "../document";
import { NoteReferencesContext } from "./note-reference";

type Context = {
	/** The saved text of a note (undefined while it loads); a hook, so a change anywhere re-renders the block. */
	useBody: (id: string) => string | undefined;
	/** Writes a note's text: its JSON and the plain words for search. */
	save: (id: string, body: string, text: string) => unknown;
	/** Makes the note that holds a new synced block; gives its id. */
	create?: () => Promise<string | null>;
};
export const SyncedBlocksContext = createContext<Context>({
	useBody: () => undefined,
	save: () => {},
});

export const INSERT_SYNCED_BLOCK_COMMAND: LexicalCommand<void> = createCommand(
	"INSERT_SYNCED_BLOCK_COMMAND",
);

type SerializedSyncedBlockNode = Spread<
	{ targetId: string },
	SerializedLexicalNode
>;

const SAVE_DELAY = 600;

/** The block's own editor: it holds the shared note's words and writes them back as they change. */
function SharedText({ targetId, body }: { targetId: string; body: string }) {
	const [parent] = useLexicalComposerContext();
	const { save } = useContext(SyncedBlocksContext);
	const editor = useMemo<LexicalEditor>(
		() =>
			createEditor({
				namespace: `synced:${targetId}`,
				parentEditor: parent,
				onError: (error) => console.error(error),
			}),
		[parent, targetId],
	);

	// The first text is set once; later saves come from this editor itself.
	useEffect(() => {
		if (body.startsWith('{"root"')) {
			try {
				editor.setEditorState(editor.parseEditorState(body));
				return;
			} catch {
				// An unreadable body starts the block empty rather than losing the page.
			}
		}
		editor.update(
			() => {
				$getRoot().clear().append($createParagraphNode());
			},
			{ discrete: true },
		);
	}, [editor]);

	useEffect(() => {
		let timer: ReturnType<typeof setTimeout> | undefined;
		let latest: string | null = null;
		const flush = () => {
			clearTimeout(timer);
			if (latest === null) return;
			const json = latest;
			latest = null;
			void save(targetId, json, plainText(json));
		};
		const stop = editor.registerUpdateListener(
			({ editorState, dirtyElements, dirtyLeaves, prevEditorState }) => {
				if (
					(dirtyElements.size === 0 && dirtyLeaves.size === 0) ||
					prevEditorState.isEmpty()
				)
					return;
				latest = JSON.stringify(editorState.toJSON());
				clearTimeout(timer);
				timer = setTimeout(flush, SAVE_DELAY);
			},
		);

		return () => {
			stop();
			flush();
		};
	}, [editor, save, targetId]);

	return (
		<LexicalNestedComposer initialEditor={editor}>
			<RichTextPlugin
				contentEditable={
					<ContentEditable
						aria-label="Synced block text"
						className="min-h-[1.75em] outline-none"
					/>
				}
				ErrorBoundary={LexicalErrorBoundary}
			/>
			<ListPlugin />
		</LexicalNestedComposer>
	);
}

function SyncedBlock({
	nodeKey,
	targetId,
}: {
	nodeKey: NodeKey;
	targetId: string;
}) {
	const [editor] = useLexicalComposerContext();
	const { useBody, create } = useContext(SyncedBlocksContext);
	const { notes, currentId } = useContext(NoteReferencesContext);
	const body = useBody(targetId);
	const [query, setQuery] = useState("");
	const [busy, setBusy] = useState(false);
	const change = (run: (node: SyncedBlockNode) => void) =>
		editor.update(() => {
			const node = $getNodeByKey(nodeKey);
			if (node instanceof SyncedBlockNode) run(node);
		});

	if (!targetId) {
		const matches = notes.filter(
			(note) =>
				note.id !== currentId &&
				note.name.toLowerCase().includes(query.toLowerCase()),
		);

		return (
			<div
				contentEditable={false}
				data-not-typeset
				className="my-2 grid gap-1 rounded-xl bg-fill p-2 font-sans select-none"
			>
				<Button
					variant="secondary"
					size="sm"
					disabled={busy || !create}
					className="justify-self-start"
					onClick={async () => {
						setBusy(true);
						const id = await create?.();
						setBusy(false);
						if (id) change((node) => node.setTarget(id));
					}}
				>
					{busy ? "Making…" : "New synced block"}
				</Button>
				<Text as="p" size="footnote" tone="secondary" className="px-1 pt-1">
					Or show a block that already exists:
				</Text>
				<SearchField
					aria-label="Find a synced block"
					placeholder="Find a note…"
					value={query}
					onChange={(event) => setQuery(event.target.value)}
				/>
				<div className="flex max-h-44 flex-col gap-0.5 overflow-y-auto">
					{matches.slice(0, 50).map((note) => (
						<Button
							key={note.id}
							variant="ghost"
							size="sm"
							className="justify-start! gap-2! rounded-md!"
							onClick={() => change((node) => node.setTarget(note.id))}
						>
							<NoteIcon className="size-4 text-label-secondary" />
							{note.name}
						</Button>
					))}
				</div>
				<Button
					variant="ghost"
					size="sm"
					className="justify-self-start"
					onClick={() => change((node) => node.remove())}
				>
					Cancel
				</Button>
			</div>
		);
	}

	return (
		<div className="group/synced relative my-2 rounded-lg border-s-2 border-accent/50 bg-accent/5 ps-3 pe-2 py-1">
			{body === undefined ? (
				<Text as="p" size="footnote" tone="secondary">
					Loading…
				</Text>
			) : (
				<SharedText key={targetId} targetId={targetId} body={body} />
			)}
			<Button
				variant="ghost"
				size="icon-sm"
				aria-label="Remove from this note"
				contentEditable={false}
				className="absolute end-1 top-1 size-6! bg-paper/90 font-sans opacity-0 transition-opacity group-hover/synced:opacity-100 focus-visible:opacity-100"
				onClick={() => change((node) => node.remove())}
			>
				<TrashIcon className="size-3.5" />
			</Button>
		</div>
	);
}

/** A block of words kept in one note and shown, editable, wherever it is used; a change shows in every place. */
export class SyncedBlockNode extends DecoratorNode<ReactNode> {
	__targetId: string;

	static getType() {
		return "synced-block";
	}

	static clone(node: SyncedBlockNode) {
		return new SyncedBlockNode(node.__targetId, node.__key);
	}

	static importJSON(json: SerializedSyncedBlockNode) {
		return new SyncedBlockNode(json.targetId ?? "");
	}

	constructor(targetId = "", key?: NodeKey) {
		super(key);
		this.__targetId = targetId;
	}

	exportJSON(): SerializedSyncedBlockNode {
		return { type: "synced-block", version: 1, targetId: this.__targetId };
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
		return "";
	}

	setTarget(targetId: string) {
		const writable = this.getWritable();
		writable.__targetId = targetId;

		return writable;
	}

	decorate() {
		return <SyncedBlock nodeKey={this.getKey()} targetId={this.__targetId} />;
	}
}

export function $isSyncedBlockNode(
	node: LexicalNode | null | undefined,
): node is SyncedBlockNode {
	return node instanceof SyncedBlockNode;
}
