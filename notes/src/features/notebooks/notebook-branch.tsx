import { ALL_NOTES_ID } from "@/features/notebooks/notebook";
import type { useTreeDrag } from "@/features/notebooks/notebook-drag";
import { NotebookRow } from "@/features/notebooks/notebook-row";
import type { Notebook } from "@/features/notebooks/notebook-state";

type Props = {
	notebook: Notebook;
	/** The folder whose children to list; null is the top of the notebook. */
	parentId: string | null;
	depth: number;
	open: ReadonlySet<string>;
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
	return (
		notebook
			.childrenOf(parentId)
			// "All notes" is the front page, not a place in the tree.
			.filter((artifact) => artifact.id !== ALL_NOTES_ID)
			.map((artifact) => (
				<NotebookRow
					key={artifact.id}
					notebook={notebook}
					artifact={artifact}
					depth={depth}
					isOpen={open.has(artifact.id)}
					drag={dragFor(artifact)}
					onToggle={onToggle}
				>
					{artifact.kind === "folder" && (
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
			))
	);
}
