import { SidebarGroup, SidebarMenu } from "@passui/react/sidebar";
import { Text } from "@passui/react/text";
import { useState } from "react";
import { ALL_NOTES_ID, type Artifact } from "@/features/notebooks/notebook";
import { useTreeDrag } from "@/features/notebooks/notebook-drag";
import { NotebookRow } from "@/features/notebooks/notebook-row";
import type { Notebook } from "@/features/notebooks/notebook-state";

type Props = { notebook: Notebook; className?: string };

/** The notebook: every folder and note as a tree you can open, rename and drag. */
export function NotebookTree({ notebook, className }: Props) {
	const [open, setOpen] = useState<ReadonlySet<string>>(new Set());

	const toggle = (id: string, to = !open.has(id)) =>
		setOpen((ids) => {
			const next = new Set(ids);
			if (to) next.add(id);
			else next.delete(id);
			return next;
		});

	const dragFor = useTreeDrag(notebook, (id) => toggle(id, true));

	return (
		<SidebarGroup className={className}>
			<Text
				as="h2"
				size="footnote"
				tone="secondary"
				weight="medium"
				className="ps-2"
			>
				Notebook
			</Text>
			<SidebarMenu>
				{visibleRows(notebook, open).map(({ artifact, depth }) => (
					<NotebookRow
						key={artifact.id}
						notebook={notebook}
						artifact={artifact}
						depth={depth}
						isOpen={open.has(artifact.id)}
						drag={dragFor(artifact)}
						onToggle={toggle}
					/>
				))}
			</SidebarMenu>
		</SidebarGroup>
	);
}

/** Every row that is showing, in order, with how deep it sits. */
function visibleRows(notebook: Notebook, open: ReadonlySet<string>) {
	const rows: { artifact: Artifact; depth: number }[] = [];
	const walk = (parentId: string | null, depth: number) => {
		for (const artifact of notebook.childrenOf(parentId)) {
			// "All notes" is the front page, not a place in the tree.
			if (artifact.id === ALL_NOTES_ID) continue;
			rows.push({ artifact, depth });
			if (open.has(artifact.id)) walk(artifact.id, depth + 1);
		}
	};
	walk(null, 0);
	return rows;
}
