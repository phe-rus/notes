import { BookIcon } from "@passui/icons/book";
import { DatabaseIcon } from "@passui/icons/database";
import { DuplicateIcon } from "@passui/icons/duplicate";
import { EditIcon } from "@passui/icons/edit";
import { EyeIcon } from "@passui/icons/eye";
import { EyeOffIcon } from "@passui/icons/eye-off";
import { FileAddIcon } from "@passui/icons/file-add";
import { FolderAddIcon } from "@passui/icons/folder-add";
import { FolderSearchIcon } from "@passui/icons/folder-search";
import { LayoutIcon } from "@passui/icons/layout";
import { LockIcon } from "@passui/icons/lock";
import { MoreIcon } from "@passui/icons/more";
import { NetworkIcon } from "@passui/icons/network";
import { PdfIcon } from "@passui/icons/pdf";
import { PinIcon } from "@passui/icons/pin";
import { PlusIcon } from "@passui/icons/plus";
import { PrintIcon } from "@passui/icons/print";
import { RenameIcon } from "@passui/icons/rename";
import { TrashIcon } from "@passui/icons/trash";
import { UnlockIcon } from "@passui/icons/unlock";
import { Button } from "@passui/react/button";
import { Dialog, DialogContent, DialogTitle } from "@passui/react/dialog";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@passui/react/dropdown-menu";
import { Input } from "@passui/react/input";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { CollectionViewOptions } from "@/components/collections/collection-view-options";
import { DatabaseSettings } from "@/components/collections/database-settings";
import { useMakeBook } from "@/features/books/book";
import { hasMindMap, useStartMindMap } from "@/features/mind-maps/mind-maps";
import { printNote, saveNoteAsPdf } from "@/features/notebooks/note-pdf";
import {
	ALL_NOTES_ID,
	type Artifact,
	useListedArtifacts,
} from "@/features/notebooks/notebook";
import type { Notebook } from "@/features/notebooks/notebook-state";
import {
	SmartFolderDialog,
	smartQuery,
} from "@/features/notebooks/smart-folder";
import { checkLock, lockStateQuery } from "@/features/security/lock";
import { UnlockPad } from "@/features/security/unlock-pad";

type Props = {
	inline?: boolean;
	notebook: Notebook;
	artifact: Artifact;
	/** Makes a note or a folder inside this row. */
	onAdd: (kind: "file" | "folder") => void;
};

/** The options menu and the add button that appear at the end of a row. */
export function ItemActions({
	notebook,
	artifact,
	onAdd,
	inline = false,
}: Props) {
	const [databaseOpen, setDatabaseOpen] = useState(false);
	const [naming, setNaming] = useState<"create" | "rename" | null>(null);
	const [draft, setDraft] = useState("");
	const makeBook = useMakeBook();
	const startMindMap = useStartMindMap();
	const artifacts = useListedArtifacts();
	const [smartOpen, setSmartOpen] = useState(false);
	const navigate = useNavigate();
	const lock = useQuery(lockStateQuery);
	const [unlocking, setUnlocking] = useState(false);
	const { id, name } = artifact;
	const fixed = id === ALL_NOTES_ID;

	return (
		<div
			className={
				inline
					? "flex items-center gap-1.5 [&>button]:size-9! [&>button]:rounded-full [&>button]:bg-paper"
					: "absolute inset-y-0 inset-e-1 flex items-center gap-0.5 opacity-0 transition-opacity group-has-focus-visible/row:opacity-100 group-hover/row:opacity-100 has-data-[state=open]:opacity-100 max-md:opacity-100"
			}
		>
			{!fixed && (
				<DropdownMenu placement="bottom-end">
					<DropdownMenuTrigger
						render={
							<Button
								variant="ghost"
								size="icon-xs"
								aria-label={`Options for ${name}`}
							/>
						}
					>
						<MoreIcon />
					</DropdownMenuTrigger>
					<DropdownMenuContent>
						{inline &&
							artifact.kind === "folder" &&
							!artifact.database?.enabled &&
							!artifact.book && <CollectionViewOptions />}
						{artifact.kind === "folder" && !artifact.sensitive && (
							<DropdownMenuItem
								value="mind-map"
								disabled={startMindMap.isPending}
								onSelect={() => startMindMap.mutate(id)}
							>
								<NetworkIcon className="size-4" />
								{hasMindMap(artifact) ? "Open mind map" : "Create mind map"}
							</DropdownMenuItem>
						)}
						{artifact.kind === "folder" && (
							<DropdownMenuItem
								value="database"
								onSelect={() => setDatabaseOpen(true)}
							>
								<DatabaseIcon className="size-4" />
								{artifact.database ? "Database settings" : "Set up database…"}
							</DropdownMenuItem>
						)}
						{artifact.kind === "folder" && !artifact.sensitive && (
							<DropdownMenuItem
								value="smart"
								onSelect={() => setSmartOpen(true)}
							>
								<FolderSearchIcon className="size-4" />
								{smartQuery(artifact)
									? "Smart folder rule…"
									: "Make a smart folder…"}
							</DropdownMenuItem>
						)}
						{artifact.kind === "folder" && (
							<DropdownMenuItem
								value="book"
								onSelect={() =>
									artifact.book
										? void navigate({
												to: "/$id",
												params: { id: artifact.id },
												search: { book: true },
											})
										: makeBook.mutate({ folder: artifact, list: artifacts })
								}
							>
								<BookIcon className="size-4" />
								{artifact.book ? "Open book page" : "Make this a book"}
							</DropdownMenuItem>
						)}
						<DropdownMenuItem
							value="pin"
							onSelect={() => {
								void notebook.setPinned(id, !artifact.pinned);
							}}
						>
							<PinIcon className="size-4" />
							{artifact.pinned ? "Unpin" : "Pin to top"}
						</DropdownMenuItem>
						{artifact.kind === "file" && (
							<DropdownMenuItem
								value="sensitive"
								className={
									artifact.sensitive
										? "text-warning! data-[highlighted]:bg-warning/15!"
										: undefined
								}
								disabled={notebook.sensitivePending}
								onSelect={() => {
									void notebook.setSensitive(id, !artifact.sensitive);
								}}
							>
								{artifact.sensitive ? (
									<EyeIcon className="size-4" />
								) : (
									<EyeOffIcon className="size-4" />
								)}
								{artifact.sensitive
									? "Remove sensitive marking"
									: "Mark sensitive"}
							</DropdownMenuItem>
						)}
						{artifact.kind === "folder" && (
							<DropdownMenuItem
								value="lock-folder"
								className={
									artifact.sensitive
										? "text-warning! data-[highlighted]:bg-warning/15!"
										: undefined
								}
								disabled={notebook.sensitivePending}
								onSelect={() => {
									if (artifact.sensitive && lock.data?.kind) setUnlocking(true);
									else void notebook.setSensitive(id, !artifact.sensitive);
								}}
							>
								{artifact.sensitive ? (
									<UnlockIcon className="size-4" />
								) : (
									<LockIcon className="size-4" />
								)}
								{artifact.sensitive ? "Unlock this folder" : "Lock this folder"}
							</DropdownMenuItem>
						)}
						{artifact.kind === "file" && !artifact.sensitive && (
							<DropdownMenuItem
								value="template"
								disabled={notebook.templatePending}
								onSelect={() => {
									void notebook.setTemplate(id, !artifact.isTemplate);
								}}
							>
								<LayoutIcon className="size-4" />
								{artifact.isTemplate
									? "Stop using as template"
									: "Use as template"}
							</DropdownMenuItem>
						)}
						{artifact.isTemplate && (
							<DropdownMenuItem
								value="from-template"
								disabled={notebook.templatePending}
								onSelect={() => {
									void notebook.useTemplate(id, artifact.parentId);
								}}
							>
								<FileAddIcon className="size-4" />
								New from this template
							</DropdownMenuItem>
						)}
						{artifact.kind === "file" && !artifact.sensitive && (
							<DropdownMenuItem
								value="duplicate"
								onSelect={() => {
									void notebook.duplicate(id);
								}}
							>
								<DuplicateIcon className="size-4" />
								Duplicate
							</DropdownMenuItem>
						)}
						{artifact.kind === "file" && (
							<DropdownMenuItem
								value="pdf"
								onSelect={() => {
									void saveNoteAsPdf(name, () =>
										navigate({ to: "/$id", params: { id } }),
									);
								}}
							>
								<PdfIcon className="size-4" />
								Save as PDF…
							</DropdownMenuItem>
						)}
						{artifact.kind === "file" && (
							<DropdownMenuItem
								value="print"
								onSelect={() => {
									void printNote(() =>
										navigate({ to: "/$id", params: { id } }),
									);
								}}
							>
								<PrintIcon className="size-4" />
								Print…
							</DropdownMenuItem>
						)}
						<DropdownMenuItem
							value="rename"
							onSelect={() => {
								if (inline) {
									setDraft(name);
									setNaming("rename");
								} else notebook.startEditing(id);
							}}
						>
							<RenameIcon className="size-4" />
							Rename
						</DropdownMenuItem>
						<DropdownMenuItem
							value="delete"
							className="text-danger! data-[highlighted]:bg-danger/15!"
							onSelect={() => notebook.askDelete(artifact)}
						>
							<TrashIcon className="size-4" />
							Delete
						</DropdownMenuItem>
					</DropdownMenuContent>
				</DropdownMenu>
			)}
			{artifact.kind === "file" ? (
				<Button
					variant="ghost"
					size="icon-xs"
					aria-label={`Add a sub-note to ${name}`}
					onClick={() => onAdd("file")}
				>
					<PlusIcon />
				</Button>
			) : (
				<DropdownMenu placement="bottom-end">
					<DropdownMenuTrigger
						render={
							<Button
								variant="ghost"
								size="icon-xs"
								aria-label={`Add inside ${name}`}
							/>
						}
					>
						<PlusIcon />
					</DropdownMenuTrigger>
					<DropdownMenuContent>
						<DropdownMenuItem
							className="gap-2 text-footnote!"
							value="note"
							onSelect={() => onAdd("file")}
						>
							<EditIcon className="size-4" />
							New note
						</DropdownMenuItem>
						<DropdownMenuItem
							className="gap-2 text-footnote!"
							value="folder"
							onSelect={() => {
								if (inline) {
									setDraft("");
									setNaming("create");
								} else onAdd("folder");
							}}
						>
							<FolderAddIcon className="size-4" />
							New folder
						</DropdownMenuItem>
					</DropdownMenuContent>
				</DropdownMenu>
			)}
			<Dialog
				open={naming !== null}
				onOpenChange={({ open }) => !open && setNaming(null)}
			>
				<DialogContent className="w-[calc(100%-2rem)]! max-w-sm! gap-4! rounded-3xl! p-5!">
					<DialogTitle>
						{naming === "rename" ? "Rename folder" : "New folder"}
					</DialogTitle>
					<form
						className="grid gap-4"
						onSubmit={async (event) => {
							event.preventDefault();
							if (!draft.trim()) return;
							if (naming === "create") await notebook.createFolder(id, draft);
							else await notebook.rename(artifact, draft);
							setNaming(null);
						}}
					>
						<Input
							autoFocus
							aria-label="Folder name"
							value={draft}
							onChange={(event) => setDraft(event.target.value)}
						/>
						<div className="flex justify-end gap-2">
							<Button
								type="button"
								variant="ghost"
								onClick={() => setNaming(null)}
							>
								Cancel
							</Button>
							<Button type="submit" disabled={!draft.trim()}>
								{naming === "rename" ? "Save" : "Create"}
							</Button>
						</div>
					</form>
				</DialogContent>
			</Dialog>
			{smartOpen && (
				<SmartFolderDialog
					folder={artifact}
					onClose={() => setSmartOpen(false)}
				/>
			)}
			{databaseOpen && (
				<DatabaseSettings
					folder={artifact}
					onClose={() => setDatabaseOpen(false)}
				/>
			)}
			{unlocking && lock.data?.kind && (
				<Dialog open onOpenChange={({ open }) => !open && setUnlocking(false)}>
					<DialogContent className="max-w-sm">
						<DialogTitle className="sr-only">Unlock {name}</DialogTitle>
						<UnlockPad
							kind={lock.data.kind}
							title={`Unlock ${name}`}
							onCancel={() => setUnlocking(false)}
							onSubmit={async (secret) => {
								const { ok, wait } = await checkLock(secret);
								if (!ok)
									return wait > 0
										? `Too many tries. Wait ${wait} seconds.`
										: `Wrong ${lock.data?.kind ?? "code"}`;
								setUnlocking(false);
								await notebook.setSensitive(id, false);

								return null;
							}}
						/>
					</DialogContent>
				</Dialog>
			)}
		</div>
	);
}
