import { PlusIcon } from "@passui/icons/plus";
import { cn } from "@passui/react/cn";
import { useState } from "react";
import { IconButton } from "@/components/icon-button";
import type { Artifact } from "@/features/notebooks/notebook";
import { useTreeDrag } from "@/features/notebooks/notebook-drag";
import { NotebookRow } from "@/features/notebooks/notebook-row";
import type { Notebook } from "@/features/notebooks/notebook-state";
import { heading } from "@/features/notebooks/notebook-styles";

type Props = { notebook: Notebook; active: boolean };

/** The workspace: every note and folder as a tree you can open, rename and drag. */
export function NotebookTree({ notebook, active }: Props) {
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
		<section className={cn("grid gap-2", !active && "max-md:hidden")}>
			<header className={cn("flex items-center justify-between")}>
				<h2 className={heading}>Workspace</h2>
				<IconButton
					label="Add note"
					onClick={() => notebook.create(null)}
					className="max-md:hidden"
				>
					<PlusIcon aria-hidden className={cn("size-3.5")} />
				</IconButton>
			</header>

			<ul className={cn("flex min-w-0 flex-col gap-0.5")}>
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
			</ul>
		</section>
	);
}

/** Every row that is showing, in order, with how deep it sits. */
function visibleRows(notebook: Notebook, open: ReadonlySet<string>) {
	const rows: { artifact: Artifact; depth: number }[] = [];
	const walk = (parentId: string | null, depth: number) => {
		for (const artifact of notebook.childrenOf(parentId)) {
			rows.push({ artifact, depth });
			if (open.has(artifact.id)) walk(artifact.id, depth + 1);
		}
	};
	walk(null, 0);
	return rows;
}
