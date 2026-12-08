import { SidebarGroup, SidebarMenu } from "@passui/react/sidebar";
import { Text } from "@passui/react/text";
import { useCreateAtom } from "@tanstack/react-store";
import { NotebookBranch } from "@/features/notebooks/notebook-branch";
import { useTreeDrag } from "@/features/notebooks/notebook-drag";
import type { Notebook } from "@/features/notebooks/notebook-state";

type Props = { notebook: Notebook; className?: string };

/** The notebook: every folder and note as a tree you can open, rename and drag. */
export function NotebookTree({ notebook, className }: Props) {
	const open = useCreateAtom<ReadonlySet<string>>(new Set<string>());

	const toggle = (id: string, to?: boolean) =>
		open.set((ids) => {
			const next = new Set(ids);
			if (to ?? !ids.has(id)) next.add(id);
			else next.delete(id);
			return next;
		});

	const dragFor = useTreeDrag(notebook, (id) => toggle(id, true));

	return (
		<SidebarGroup className={className}>
			<Text
				as="h2"
				size="caption"
				tone="secondary"
				weight="medium"
				className="sticky top-0 z-10 bg-(--window) py-1 ps-2"
			>
				Notebook
			</Text>
			<SidebarMenu>
				<NotebookBranch
					notebook={notebook}
					parentId={null}
					depth={0}
					open={open}
					dragFor={dragFor}
					onToggle={toggle}
				/>
			</SidebarMenu>
		</SidebarGroup>
	);
}
