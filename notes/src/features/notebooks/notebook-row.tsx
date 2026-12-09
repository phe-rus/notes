import { ChevronRightIcon } from "@passui/icons/chevron-right";
import { FolderIcon } from "@passui/icons/folder";
import { NoteIcon } from "@passui/icons/note";
import { cn } from "@passui/react/cn";
import {
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
} from "@passui/react/sidebar";
import { Text } from "@passui/react/text";
import { type Atom, useSelector } from "@tanstack/react-store";
import type { ReactNode } from "react";
import {
	ALL_NOTES_ID,
	type Artifact,
	notesIn,
} from "@/features/notebooks/notebook";
import type { useTreeDrag } from "@/features/notebooks/notebook-drag";
import { NotebookRowActions } from "@/features/notebooks/notebook-row-actions";
import type { Notebook } from "@/features/notebooks/notebook-state";
import { INDENT } from "@/features/notebooks/notebook-styles";
import { formatAge } from "@/lib/format-age";

type Props = {
	notebook: Notebook;
	artifact: Artifact;
	depth: number;
	open: Atom<ReadonlySet<string>>;
	drag: ReturnType<ReturnType<typeof useTreeDrag>>;
	onToggle: (id: string, to?: boolean) => void;
	/** The rows inside a folder, shown while it is open. */
	children?: ReactNode;
};

/** One line of the tree: a folder or note with its rename box and actions. */
export function NotebookRow({
	notebook,
	artifact,
	depth,
	open,
	drag,
	onToggle,
	children,
}: Props) {
	const { id, name, kind } = artifact;
	const isOpen = useSelector(open, (ids) => ids.has(id));
	const fixed = id === ALL_NOTES_ID;
	const isFolder = kind === "folder";
	const isCurrent = isFolder
		? notebook.folderId === id || (fixed && notebook.atFront)
		: notebook.selectedId === id;
	const Icon = isFolder ? FolderIcon : NoteIcon;
	// The folder icon gives its place to the chevron while the row is hovered.
	const icon = (
		<span
			data-chevron
			className="relative grid size-4 shrink-0 place-items-center"
		>
			<Icon
				className={cn(
					"size-4 transition-opacity duration-(--duration-instant)",
					isFolder && "fill-accent text-accent group-hover/row:opacity-0",
				)}
			/>
			{isFolder && (
				<ChevronRightIcon
					className={cn(
						"absolute size-4 text-label-tertiary opacity-0 transition-[opacity,rotate] duration-(--duration-fast) ease-standard group-hover/row:opacity-100 motion-reduce:transition-none",
						isOpen && "rotate-90",
					)}
				/>
			)}
		</span>
	);

	return (
		<SidebarMenuItem>
			<div
				{...drag.target}
				className="group/row relative rounded-lg data-[zone=before]:shadow-[0_-2px_0_0_var(--color-accent)] data-[zone=after]:shadow-[0_2px_0_0_var(--color-accent)] data-[zone=inside]:ring-2 data-[zone=inside]:ring-accent/60"
			>
				<div>
					{notebook.editingId === id ? (
						<span
							className="flex min-h-7 items-center gap-2 rounded-lg bg-fill px-2"
							style={{ paddingInlineStart: 8 + depth * INDENT }}
						>
							{icon}
							<input
								{...notebook.nameInput(artifact)}
								className="min-w-0 grow bg-transparent text-footnote text-label outline-none"
							/>
						</span>
					) : (
						<SidebarMenuButton
							className="text-start"
							size="sm"
							// The row stays full width; only what is in it steps in per level.
							style={{ paddingInlineStart: 8 + depth * INDENT }}
							isActive={isCurrent}
							render={
								<button
									type="button"
									data-note-target={isFolder ? undefined : id}
									{...drag.source}
									aria-expanded={isFolder ? isOpen : undefined}
									onClick={(event) => {
										// The chevron only toggles the folder, without opening its page.
										if (
											isFolder &&
											(event.target as Element).closest("[data-chevron]")
										) {
											onToggle(id);
											return;
										}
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
							icon={icon}
							badge={
								!fixed && (
									<Text
										as="span"
										size="caption2"
										tone="secondary"
										className="shrink-0 whitespace-nowrap max-md:me-15 group-hover/row:hidden group-has-focus-visible/row:hidden group-has-data-[state=open]/row:hidden max-md:group-hover/row:inline"
									>
										{/* A folder says how many notes it holds; a note says when it changed. */}
										{isFolder
											? notesIn(notebook.artifacts, id).length
											: formatAge(artifact.updatedAt, Date.now())}
									</Text>
								)
							}
						>
							<span className="truncate">{name}</span>
						</SidebarMenuButton>
					)}
				</div>

				{!fixed && notebook.editingId !== id && (
					<NotebookRowActions
						notebook={notebook}
						artifact={artifact}
						onAdd={(kind) => {
							onToggle(id, true);
							void (kind === "folder"
								? notebook.createFolder(id)
								: notebook.create(id));
						}}
					/>
				)}
			</div>

			{children && (
				<div
					inert={!isOpen}
					className={cn(
						"grid transition-[grid-template-rows,opacity] duration-(--duration-fast) ease-standard motion-reduce:transition-none",
						isOpen
							? "grid-rows-[1fr] opacity-100"
							: "grid-rows-[0fr] opacity-0",
					)}
				>
					<div className="min-h-0 overflow-hidden">
						<SidebarMenu>{children}</SidebarMenu>
					</div>
				</div>
			)}
		</SidebarMenuItem>
	);
}
