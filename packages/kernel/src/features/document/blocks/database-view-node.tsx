import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { FolderIcon } from "@passui/icons/folder";
import { TrashIcon } from "@passui/icons/trash";
import { Button } from "@passui/react/button";
import { Text } from "@passui/react/text";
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
import { createContext, type ReactNode, useContext } from "react";

export type DatabaseChoice = { id: string; name: string; database: boolean };

type Context = {
	folders: DatabaseChoice[];
	/** Draws one folder as its database (table, board, gallery or list); the app supplies it. */
	render?: (folderId: string) => ReactNode;
};
export const DatabaseViewsContext = createContext<Context>({ folders: [] });

export const INSERT_DATABASE_VIEW_COMMAND: LexicalCommand<void> = createCommand(
	"INSERT_DATABASE_VIEW_COMMAND",
);

type SerializedDatabaseViewNode = Spread<
	{ folderId: string },
	SerializedLexicalNode
>;

function DatabaseView({
	nodeKey,
	folderId,
}: {
	nodeKey: NodeKey;
	folderId: string;
}) {
	const [editor] = useLexicalComposerContext();
	const { folders, render } = useContext(DatabaseViewsContext);
	const folder = folders.find((item) => item.id === folderId);
	const change = (run: (node: DatabaseViewNode) => void) =>
		editor.update(() => {
			const node = $getNodeByKey(nodeKey);
			if (node instanceof DatabaseViewNode) run(node);
		});

	if (!folderId)
		return (
			<div
				contentEditable={false}
				data-not-typeset
				className="my-2 grid gap-1 rounded-xl bg-fill p-2 font-sans select-none"
			>
				<Text as="p" size="footnote" tone="secondary" className="px-2 pt-1">
					Show which folder?
				</Text>
				<div className="flex max-h-56 flex-col gap-0.5 overflow-y-auto">
					{[...folders]
						.sort((a, b) => Number(b.database) - Number(a.database))
						.map((item) => (
							<Button
								key={item.id}
								variant="ghost"
								size="sm"
								className="justify-start! gap-2! rounded-md!"
								onClick={() => change((node) => node.setFolder(item.id))}
							>
								<FolderIcon className="size-4 text-label-secondary" />
								{item.name}
							</Button>
						))}
					{folders.length === 0 && (
						<Text as="p" size="footnote" tone="secondary" className="px-2 py-1">
							There are no folders yet.
						</Text>
					)}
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

	return (
		<div
			contentEditable={false}
			data-not-typeset
			className="group/database relative my-2 overflow-hidden rounded-xl border border-separator/60 font-sans select-none"
		>
			<div className="flex items-center gap-2 px-3 pt-2">
				<FolderIcon className="size-4 text-label-secondary" />
				<Text as="span" size="footnote" weight="semibold" truncate>
					{folder?.name ?? "Unavailable folder"}
				</Text>
			</div>
			<div className="max-h-[28rem] overflow-auto">
				{folder ? render?.(folder.id) : null}
			</div>
			<Button
				variant="ghost"
				size="icon-sm"
				aria-label="Remove this view"
				className="absolute end-1 top-1 size-6! bg-paper/90 opacity-0 transition-opacity group-hover/database:opacity-100 focus-visible:opacity-100"
				onClick={() => change((node) => node.remove())}
			>
				<TrashIcon className="size-3.5" />
			</Button>
		</div>
	);
}

/** A folder shown inside a note as its database. The folder keeps its own rows; the note only points at it. */
export class DatabaseViewNode extends DecoratorNode<ReactNode> {
	__folderId: string;

	static getType() {
		return "database-view";
	}

	static clone(node: DatabaseViewNode) {
		return new DatabaseViewNode(node.__folderId, node.__key);
	}

	static importJSON(json: SerializedDatabaseViewNode) {
		return new DatabaseViewNode(json.folderId ?? "");
	}

	constructor(folderId = "", key?: NodeKey) {
		super(key);
		this.__folderId = folderId;
	}

	exportJSON(): SerializedDatabaseViewNode {
		return { type: "database-view", version: 1, folderId: this.__folderId };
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

	setFolder(folderId: string) {
		const writable = this.getWritable();
		writable.__folderId = folderId;

		return writable;
	}

	decorate() {
		return <DatabaseView nodeKey={this.getKey()} folderId={this.__folderId} />;
	}
}

export function $isDatabaseViewNode(
	node: LexicalNode | null | undefined,
): node is DatabaseViewNode {
	return node instanceof DatabaseViewNode;
}
