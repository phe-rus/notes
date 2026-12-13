import { ChevronRightIcon } from "@passui/icons/chevron-right";
import { FolderIcon } from "@passui/icons/folder";
import { NoteIcon } from "@passui/icons/note";
import { cn } from "@passui/react/cn";
import {
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
} from "@passui/react/sidebar";
import { type Atom, useSelector } from "@tanstack/react-store";
import { type ReactNode, useState } from "react";
import { ALL_NOTES_ID, type Artifact } from "@/features/notebooks/notebook";
import type { useTreeDrag } from "@/features/notebooks/notebook-drag";
import { NotebookRowActions } from "@/features/notebooks/notebook-row-actions";
import type { Notebook } from "@/features/notebooks/notebook-state";
import { INDENT, treeClock } from "@/features/notebooks/notebook-styles";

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
	// A row added after the tree is up fades in; the rows that load with the tree do not.
	const [fresh] = useState(
		() => treeClock.start > 0 && Date.now() - treeClock.start > 600,
	);
	const isOpen = useSelector(open, (ids) => ids.has(id));
	const fixed = id === ALL_NOTES_ID;
	const isFolder = kind === "folder";
	// A folder, or a note that has sub-notes under it.
	const isBranch = isFolder || notebook.holds(id);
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
					isFolder && "fill-accent text-accent",
					isBranch && "group-hover/row:opacity-0",
				)}
			/>
			{isBranch && (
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
		<SidebarMenuItem
			// PassUI pads every list item, which would stack on top of the level step.
			className={cn(
				depth > 0 && "ps-0",
				fresh &&
					"animate-[row-in_var(--duration-fast)_var(--ease-standard)] motion-reduce:animate-none",
			)}
		>
			<div {...drag.target} className="group/row relative rounded-lg">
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
							// The name gives way to the buttons that appear on hover, so it never runs under them.
							className="text-start group-hover/row:pe-[3.75rem] group-has-focus-visible/row:pe-[3.75rem] group-has-data-[state=open]/row:pe-[3.75rem]"
							size="sm"
							// The row stays full width; only what is in it steps in per level.
							style={{ paddingInlineStart: 8 + depth * INDENT }}
							isActive={isCurrent}
							render={
								<button
									type="button"
									data-note-target={isFolder ? undefined : id}
									{...drag.source}
									aria-expanded={isBranch ? isOpen : undefined}
									onClick={(event) => {
										// The chevron only toggles the branch, without opening its page.
										if (
											isBranch &&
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
						>
							<span className="flex w-full min-w-0 items-center gap-2">
								<span className="min-w-0 grow truncate">{name}</span>
								{isFolder && (
									<span
										className="ms-auto shrink-0 text-caption text-label-secondary tabular-nums"
										title={`${notebook.countOf(artifact)} items`}
									>
										{notebook.countOf(artifact)}
										<span className="sr-only"> items</span>
									</span>
								)}
							</span>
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
