import { ChevronDownIcon } from "@passui/icons/chevron-down";
import { ChevronRightIcon } from "@passui/icons/chevron-right";
import { FolderIcon } from "@passui/icons/folder";
import { NoteIcon } from "@passui/icons/note";
import { Input } from "@passui/react/input";
import { SidebarMenuButton, SidebarMenuItem } from "@passui/react/sidebar";
import { Text } from "@passui/react/text";
import { ALL_NOTES_ID, type Artifact } from "@/features/notebooks/notebook";
import type { useTreeDrag } from "@/features/notebooks/notebook-drag";
import { NotebookRowActions } from "@/features/notebooks/notebook-row-actions";
import type { Notebook } from "@/features/notebooks/notebook-state";
import { INDENT } from "@/features/notebooks/notebook-styles";
import { formatAge } from "@/lib/format-age";

type Props = {
	notebook: Notebook;
	artifact: Artifact;
	depth: number;
	isOpen: boolean;
	drag: ReturnType<ReturnType<typeof useTreeDrag>>;
	onToggle: (id: string, to?: boolean) => void;
};

/** One line of the tree: a folder or note with its rename box and actions. */
export function NotebookRow({
	notebook,
	artifact,
	depth,
	isOpen,
	drag,
	onToggle,
}: Props) {
	const { id, name, kind } = artifact;
	const fixed = id === ALL_NOTES_ID;
	const isFolder = kind === "folder";
	const isCurrent = isFolder
		? notebook.folderId === id || (fixed && notebook.atFront)
		: notebook.selectedId === id;
	const Icon = isFolder ? FolderIcon : NoteIcon;
	const Chevron = isOpen ? ChevronDownIcon : ChevronRightIcon;

	return (
		<SidebarMenuItem
			{...drag.target}
			className="group/row relative rounded-lg data-[zone=before]:shadow-[0_-2px_0_0_var(--color-accent)] data-[zone=after]:shadow-[0_2px_0_0_var(--color-accent)] data-[zone=inside]:ring-2 data-[zone=inside]:ring-accent/60"
		>
			<div style={{ paddingInlineStart: depth * INDENT }}>
				{notebook.editingId === id ? (
					<Input {...notebook.nameInput(artifact)} size="sm" />
				) : (
					<SidebarMenuButton
						className="text-start"
						size="sm"
						isActive={isCurrent}
						render={
							<button
								type="button"
								{...drag.source}
								aria-expanded={isFolder ? isOpen : undefined}
								onClick={() => {
									if (isFolder) onToggle(id, fixed ? undefined : true);
									if (isFolder) notebook.openFolder(id);
									else notebook.select(id);
								}}
								onDoubleClick={() => !fixed && notebook.startEditing(id)}
								onKeyDown={(event) => {
									if (fixed) return;
									if (event.key === "F2") notebook.startEditing(id);
									if (event.key === "Delete") notebook.askDelete(artifact);
								}}
							/>
						}
						icon={
							<span className="flex items-center gap-1">
								<span className="grid size-3 place-items-center text-label-tertiary">
									{isFolder && !fixed && <Chevron className="size-3" />}
								</span>
								<Icon
									className={
										isFolder ? "size-4 fill-accent text-accent" : "size-4"
									}
								/>
							</span>
						}
						badge={
							!fixed && (
								<Text
									as="span"
									size="caption2"
									tone="secondary"
									className="shrink-0 whitespace-nowrap group-hover/row:hidden max-md:group-hover/row:inline"
								>
									{formatAge(artifact.updatedAt, Date.now())}
								</Text>
							)
						}
					>
						<span className="truncate">{name}</span>
					</SidebarMenuButton>
				)}
			</div>

			{notebook.editingId !== id && (
				<NotebookRowActions
					notebook={notebook}
					artifact={artifact}
					onAdd={() => {
						onToggle(id, true);
						void notebook.create(fixed ? null : id);
					}}
				/>
			)}
		</SidebarMenuItem>
	);
}
