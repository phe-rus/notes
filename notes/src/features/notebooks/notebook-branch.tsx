import { ALL_NOTES_ID } from "@/features/notebooks/notebook";
import type { useTreeDrag } from "@/features/notebooks/notebook-drag";
import { NotebookRow } from "@/features/notebooks/notebook-row";
import type { Notebook } from "@/features/notebooks/notebook-state";

type Props = {
	notebook: Notebook;
	/** The folder whose children to list; null is the top of the notebook. */
	parentId: string | null;
	depth: number;
	open: Atom<ReadonlySet<string>>;
	dragFor: ReturnType<typeof useTreeDrag>;
	onToggle: (id: string, to?: boolean) => void;
};

/** The rows under one folder. Each folder row holds its own branch, so opening and closing animates. */
export function NotebookBranch({
	notebook,
	parentId,
	depth,
	open,
	dragFor,
	onToggle,
}: Props) {
	// "All notes" is a place in the list above the notebook, not a row inside it.
	const rows = notebook
		.childrenOf(parentId)
		.filter((artifact) => artifact.id !== ALL_NOTES_ID);
	return rows.map((artifact) => (
		<NotebookRow
			key={artifact.id}
			notebook={notebook}
			artifact={artifact}
			depth={depth}
			open={open}
			drag={dragFor(artifact)}
			onToggle={onToggle}
		>
			{(artifact.kind === "folder" || notebook.holds(artifact.id)) && (
				<NotebookBranch
					notebook={notebook}
					parentId={artifact.id}
					depth={depth + 1}
					open={open}
					dragFor={dragFor}
					onToggle={onToggle}
				/>
			)}
		</NotebookRow>
	));
}

import type { Atom } from "@tanstack/react-store";
