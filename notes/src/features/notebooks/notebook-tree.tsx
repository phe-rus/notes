import { EditIcon } from "@passui/icons/edit";
import { FolderAddIcon } from "@passui/icons/folder-add";
import { PlusIcon } from "@passui/icons/plus";
import { Button } from "@passui/react/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@passui/react/dropdown-menu";
import { SidebarMenu } from "@passui/react/sidebar";
import { useCreateAtom } from "@tanstack/react-store";
import { useEffect } from "react";
import { NotebookBranch } from "@/features/notebooks/notebook-branch";
import { useTreeDrag } from "@/features/notebooks/notebook-drag";
import { NotebookSection } from "@/features/notebooks/notebook-section";
import type { Notebook } from "@/features/notebooks/notebook-state";
import { treeClock } from "@/features/notebooks/notebook-styles";
import { useKidMode } from "@/features/settings/kid-mode";

type Props = { notebook: Notebook; className?: string };

/** The notebook: every folder and note as a tree you can open, rename and drag. */
export function NotebookTree({ notebook, className }: Props) {
	const kid = useKidMode();
	const open = useCreateAtom<ReadonlySet<string>>(new Set<string>());
	useEffect(() => {
		treeClock.start ||= Date.now();
	}, []);

	const toggle = (id: string, to?: boolean) =>
		open.set((ids) => {
			const next = new Set(ids);
			if (to ?? !ids.has(id)) next.add(id);
			else next.delete(id);
			return next;
		});

	const dragFor = useTreeDrag(notebook, (id) => toggle(id, true));

	return (
		<NotebookSection
			id="notebook"
			title="Notebook"
			className={className}
			action={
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
							<EditIcon className="size-4" />
							New note
						</DropdownMenuItem>
						{!kid && (
							<DropdownMenuItem
								value="folder"
								onSelect={() => void notebook.createFolder(null)}
							>
								<FolderAddIcon className="size-4" />
								New folder
							</DropdownMenuItem>
						)}
					</DropdownMenuContent>
				</DropdownMenu>
			}
		>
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
		</NotebookSection>
	);
}
