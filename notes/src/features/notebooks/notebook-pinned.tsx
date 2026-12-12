import { FolderIcon } from "@passui/icons/folder";
import { NoteIcon } from "@passui/icons/note";
import {
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
} from "@passui/react/sidebar";
import { NotebookSection } from "@/features/notebooks/notebook-section";
import type { Notebook } from "@/features/notebooks/notebook-state";

type Props = { notebook: Notebook; className?: string };

/** Notes and folders you pinned, kept above the tree so they never scroll away. */
export function NotebookPinned({ notebook, className }: Props) {
	const { artifacts, selectedId } = notebook;
	const pinned = artifacts.filter((item) => item.pinned);
	if (pinned.length === 0) return null;

	return (
		<NotebookSection id="pinned" title="Pinned" className={className}>
			<SidebarMenu>
				{pinned.map((item) => (
					<SidebarMenuItem key={item.id}>
						<SidebarMenuButton
							className="text-start"
							size="sm"
							isActive={selectedId === item.id}
							icon={
								item.kind === "folder" ? (
									<FolderIcon className="size-4" />
								) : (
									<NoteIcon className="size-4" />
								)
							}
							render={
								<button
									type="button"
									data-note-target={item.id}
									onClick={() => notebook.select(item.id)}
								/>
							}
						>
							<span className="truncate">{item.name}</span>
						</SidebarMenuButton>
					</SidebarMenuItem>
				))}
			</SidebarMenu>
		</NotebookSection>
	);
}
