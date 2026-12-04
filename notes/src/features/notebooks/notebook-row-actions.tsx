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
import { IconButton, iconButtonClass } from "@/components/icon-button";
import { ALL_NOTES_ID, type Artifact } from "@/features/notebooks/notebook";
import type { Notebook } from "@/features/notebooks/notebook-state";
import { press } from "@/features/notebooks/notebook-styles";

type Props = {
	notebook: Notebook;
	artifact: Artifact;
	onAdd: () => void;
};

/** The options menu and the add button that fade in at the end of a row. */
export function NotebookRowActions({ notebook, artifact, onAdd }: Props) {
	const { id, name } = artifact;
	const fixed = id === ALL_NOTES_ID;

	return (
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
						className={iconButtonClass}
					>
						<MoreIcon aria-hidden className={cn("size-3.5 max-md:size-5")} />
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
			<IconButton label={`Add inside ${name}`} onClick={onAdd}>
				<PlusIcon aria-hidden className={cn("size-3.5 max-md:size-5")} />
			</IconButton>
		</div>
	);
}
