import { PlusIcon } from "@passui/icons/plus";
import { Button } from "@passui/react/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@passui/react/dropdown-menu";
import { SidebarGroup, SidebarMenu } from "@passui/react/sidebar";
import { Text } from "@passui/react/text";
import { useCreateAtom } from "@tanstack/react-store";
import { NotebookBranch } from "@/features/notebooks/notebook-branch";
import { useTreeDrag } from "@/features/notebooks/notebook-drag";
import type { Notebook } from "@/features/notebooks/notebook-state";
import { useKidMode } from "@/features/settings/kid-mode";

type Props = { notebook: Notebook; className?: string };

/** The notebook: every folder and note as a tree you can open, rename and drag. */
export function NotebookTree({ notebook, className }: Props) {
	const kid = useKidMode();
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
			<div className="sticky top-0 z-10 flex items-center justify-between bg-(--window) py-0.5 ps-2">
				<Text as="h2" size="caption" tone="secondary" weight="medium">
					Notebook
				</Text>
				<DropdownMenu placement="bottom-end">
					<DropdownMenuTrigger
						render={
							<Button
								variant="ghost"
								size="icon-xs"
								aria-label="Add to the notebook"
							/>
						}
					>
						<PlusIcon className="size-4" />
					</DropdownMenuTrigger>
					<DropdownMenuContent>
						<DropdownMenuItem
							value="note"
							onSelect={() => notebook.create(null)}
						>
							New note
						</DropdownMenuItem>
						{!kid && (
							<DropdownMenuItem
								value="folder"
								onSelect={() => void notebook.createFolder(null)}
							>
								New folder
							</DropdownMenuItem>
						)}
					</DropdownMenuContent>
				</DropdownMenu>
			</div>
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
