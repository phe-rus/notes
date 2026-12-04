import { ChevronRightIcon } from "@passui/icons/chevron-right";
import { FileIcon } from "@passui/icons/file";
import { FolderIcon } from "@passui/icons/folder";
import { MoreIcon } from "@passui/icons/more";
import { PlusIcon } from "@passui/icons/plus";
import { RenameIcon } from "@passui/icons/rename";
import { TrashIcon } from "@passui/icons/trash";
import { cn } from "@passui/react/cn";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@passui/react/dropdown-menu";
import { ALL_NOTES_ID, type Artifact } from "@/features/notebooks/notebook";
import type { useTreeDrag } from "@/features/notebooks/notebook-drag";
import type { Notebook } from "@/features/notebooks/notebook-state";
import {
	current,
	INDENT,
	press,
	ROW_PADDING,
	row,
	small,
} from "@/features/notebooks/notebook-styles";

type Props = {
	notebook: Notebook;
	artifact: Artifact;
	depth: number;
	isOpen: boolean;
	drag: ReturnType<ReturnType<typeof useTreeDrag>>;
	onToggle: (id: string, to?: boolean) => void;
};

/** One line of the tree: a note or folder with its rename box and actions. */
export function NotebookRow({
	notebook,
	artifact,
	depth,
	isOpen,
	drag,
	onToggle,
}: Props) {
	const { id, name } = artifact;
	const { selectedId, editingId } = notebook;
	const fixed = id === ALL_NOTES_ID;
	const isBranch = notebook.countOf(artifact) > 0 && !fixed;
	const isCurrent = selectedId === id || (fixed && selectedId === null);
	const Icon = isBranch ? FolderIcon : FileIcon;
	const style = { paddingInlineStart: ROW_PADDING + depth * INDENT };

	return (
		<li
			className={cn(
				"transition-[opacity,translate] starting:-translate-y-1 starting:opacity-0",
				press,
			)}
		>
			<div
				{...drag.target}
				className={cn(
					"group/row relative rounded-lg",
					"data-[zone=inside]:ring-2 data-[zone=inside]:ring-accent/60",
					"data-[zone=before]:shadow-[0_-2px_0_0_var(--color-accent)]",
					"data-[zone=after]:shadow-[0_2px_0_0_var(--color-accent)]",
				)}
			>
				{editingId === id ? (
					<div className={cn(row, "bg-accent/8 pe-2")} style={style}>
						<Icon aria-hidden className={cn("size-4 shrink-0 max-md:size-6")} />
						<input
							{...notebook.nameInput(artifact)}
							className={cn(
								"min-w-0 grow bg-transparent text-label outline-none selection:bg-accent/30",
							)}
						/>
					</div>
				) : (
					<button
						type="button"
						{...drag.source}
						aria-expanded={isBranch ? isOpen : undefined}
						aria-current={isCurrent || undefined}
						// A folder opens in place; only a note takes you to the page.
						onClick={() => (isBranch ? onToggle(id) : notebook.select(id))}
						onDoubleClick={() => !fixed && notebook.startEditing(id)}
						onKeyDown={(event) => {
							if (fixed) return;
							if (event.key === "F2") notebook.startEditing(id);
							if (event.key === "Delete") notebook.askDelete(artifact);
						}}
						style={style}
						className={cn(
							row,
							fixed ? "pe-8" : "pe-20 md:pe-14",
							isCurrent && current,
						)}
					>
						{/* A folder shows its chevron in place of its icon on hover. */}
						<span
							className={cn(
								"relative grid size-4 shrink-0 place-items-center max-md:size-6",
							)}
						>
							<Icon
								aria-hidden
								className={cn(
									"size-4 transition-[opacity,scale] max-md:size-6",
									press,
									isBranch &&
										"group-hover/row:scale-75 group-hover/row:opacity-0",
								)}
							/>
							{isBranch && (
								<ChevronRightIcon
									aria-hidden
									className={cn(
										"absolute size-4 scale-75 opacity-0 transition-[opacity,scale,rotate] max-md:size-5",
										press,
										"group-hover/row:scale-100 group-hover/row:opacity-100",
										isOpen && "rotate-90",
									)}
								/>
							)}
						</span>
						<span className={cn("truncate")}>{name}</span>
					</button>
				)}

				{editingId !== id && (
					<div
						className={cn(
							"absolute inset-y-0 inset-e-1 flex items-center gap-0.5",
							"translate-x-1 opacity-0 transition-[opacity,translate]",
							press,
							// No hover on a touch screen, so the actions stay in view.
							"max-md:translate-x-0 max-md:opacity-100",
							"group-hover/row:translate-x-0 group-hover/row:opacity-100",
							"group-has-focus-visible/row:translate-x-0 group-has-focus-visible/row:opacity-100",
							"has-data-[state=open]:translate-x-0 has-data-[state=open]:opacity-100",
						)}
					>
						{!fixed && (
							<DropdownMenu placement="bottom-end">
								<DropdownMenuTrigger
									aria-label={`Options for ${name}`}
									className={small}
								>
									<MoreIcon
										aria-hidden
										className={cn("size-3.5 max-md:size-5")}
									/>
								</DropdownMenuTrigger>
								<DropdownMenuContent>
									<DropdownMenuItem
										value="rename"
										onSelect={() => notebook.startEditing(id)}
									>
										<RenameIcon aria-hidden className={cn("size-4")} />
										Rename
									</DropdownMenuItem>
									<DropdownMenuItem
										value="delete"
										onSelect={() => notebook.askDelete(artifact)}
									>
										<TrashIcon aria-hidden className={cn("size-4")} />
										Delete
									</DropdownMenuItem>
								</DropdownMenuContent>
							</DropdownMenu>
						)}
						<button
							type="button"
							aria-label={`Add inside ${name}`}
							onClick={() => {
								onToggle(id, true);
								void notebook.create(fixed ? null : id);
							}}
							className={small}
						>
							<PlusIcon aria-hidden className={cn("size-3.5 max-md:size-5")} />
						</button>
					</div>
				)}
			</div>
		</li>
	);
}
