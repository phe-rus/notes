import { ChevronRightIcon } from "@passui/icons/chevron-right";
import { FolderIcon } from "@passui/icons/folder";
import { NoteIcon } from "@passui/icons/note";
import { cn } from "@passui/react/cn";
import { useEffect, useRef } from "react";
import { useFolded } from "@/features/notebooks/home";
import type { Artifact } from "@/features/notebooks/notebook";
import type { useTreeDrag } from "@/features/notebooks/notebook-drag";
import { NotebookRowActions } from "@/features/notebooks/notebook-row-actions";
import type { Notebook } from "@/features/notebooks/notebook-state";

type Props = {
	folder: Artifact;
	depth: number;
	notebook: Notebook;
	dragFor: ReturnType<typeof useTreeDrag>;
};

export function HomeTreeRow({ folder, depth, notebook, dragFor }: Props) {
	const [open, setOpen] = useFolded(`folder:${folder.id}`, false);
	const drag = dragFor(folder);
	// A row held over a closed folder asks it to open (see the drag hook).
	useEffect(() => {
		const opens = (e: Event) => {
			if ((e as CustomEvent<string>).detail === folder.id) setOpen(true);
		};
		window.addEventListener("notables:open-folder", opens);
		return () => window.removeEventListener("notables:open-folder", opens);
	});
	const inside = notebook.childrenOf(folder.id).filter((a) => !a.isTemplate);
	const isFolder = folder.kind === "folder";
	// An unfolded folder reads stronger than the rest, so the open branches of the tree show at a glance.
	const unfolded = open && inside.length > 0;
	const seen = useRef(false);
	if (open) seen.current = true;
	// The options and add buttons show on an unfolded folder and on every note or folder inside one.
	const actions = unfolded || depth > 0;

	return (
		<>
			<div
				{...drag.target}
				className={cn(
					"group/row relative flex h-11 items-center rounded-xl pe-0.5 text-body text-label transition-[background-color,transform] duration-150 active:scale-[0.985] active:bg-fill",
					unfolded ? "bg-fill font-medium" : "bg-fill/60",
				)}
				style={{ paddingInlineStart: `${0.625 + depth * 1.25}rem` }}
			>
				<button
					type="button"
					{...drag.source}
					className={cn(
						"flex h-full min-w-0 grow items-center gap-2.5 text-start",
						actions && inside.length === 0 && "me-14",
					)}
					onClick={() =>
						isFolder
							? notebook.openFolder(folder.id)
							: notebook.select(folder.id)
					}
				>
					{isFolder ? (
						<FolderIcon className="size-5 shrink-0 fill-accent text-accent" />
					) : (
						<NoteIcon className="size-5 shrink-0 text-label-tertiary" />
					)}
					<span className="min-w-0 grow truncate">{folder.name}</span>
					{isFolder && (
						<span
							className="shrink-0 text-caption text-label-secondary tabular-nums"
							title={`${notebook.countOf(folder)} items`}
						>
							{notebook.countOf(folder)}
							<span className="sr-only"> items</span>
						</span>
					)}
				</button>
				{inside.length > 0 && (
					<button
						type="button"
						aria-label={`${open ? "Collapse" : "Expand"} ${folder.name}`}
						aria-expanded={open}
						className={cn(
							"grid size-11 shrink-0 place-items-center rounded-full text-label-tertiary",
							actions && "me-14",
						)}
						onClick={() => setOpen(!open)}
					>
						<ChevronRightIcon
							className={cn(
								"size-3.5 transition-transform",
								open && "rotate-90",
							)}
						/>
					</button>
				)}
				{actions && (
					<NotebookRowActions
						notebook={notebook}
						artifact={folder}
						onAdd={(kind) =>
							void (kind === "folder"
								? notebook.createFolder(folder.id)
								: notebook.create(folder.id))
						}
					/>
				)}
			</div>
			{/* The children stay mounted once opened so folding them away can animate. */}
			{(open || seen.current) && inside.length > 0 && (
				<div
					inert={!open}
					className={cn(
						"grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none",
						open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
					)}
				>
					<div className="flex min-h-0 flex-col gap-px overflow-hidden">
						{inside.map((child) => (
							<HomeTreeRow
								key={child.id}
								folder={child}
								depth={depth + 1}
								notebook={notebook}
								dragFor={dragFor}
							/>
						))}
					</div>
				</div>
			)}
		</>
	);
}
