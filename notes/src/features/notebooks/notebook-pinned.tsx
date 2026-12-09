import { FolderIcon } from "@passui/icons/folder";
import { NoteIcon } from "@passui/icons/note";
import {
	SidebarGroup,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
} from "@passui/react/sidebar";
import { Text } from "@passui/react/text";
import type { Notebook } from "@/features/notebooks/notebook-state";

type Props = { notebook: Notebook; className?: string };

/** Notes and folders you pinned, kept above the tree so they never scroll away. */
export function NotebookPinned({ notebook, className }: Props) {
	const { artifacts, selectedId } = notebook;
	const pinned = artifacts.filter((item) => item.pinned);
	if (pinned.length === 0) return null;

	return (
		<SidebarGroup className={className}>
			<Text
				as="h2"
				size="caption"
				tone="secondary"
				weight="medium"
				className="sticky top-0 z-10 bg-(--window) py-1 ps-2"
			>
				Pinned
			</Text>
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
									onClick={() => notebook.select(item.id)}
								/>
							}
						>
							<span className="truncate">{item.name}</span>
						</SidebarMenuButton>
					</SidebarMenuItem>
				))}
			</SidebarMenu>
		</SidebarGroup>
	);
}
