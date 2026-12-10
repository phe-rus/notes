import { EditIcon } from "@passui/icons/edit";
import { FolderAddIcon } from "@passui/icons/folder-add";
import { MoreIcon } from "@passui/icons/more";
import { PlusIcon } from "@passui/icons/plus";
import { RenameIcon } from "@passui/icons/rename";
import { TrashIcon } from "@passui/icons/trash";
import { Button } from "@passui/react/button";
import { Dialog, DialogContent, DialogTitle } from "@passui/react/dialog";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@passui/react/dropdown-menu";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { BookSetup } from "@/features/books/book-setup";
import { ALL_NOTES_ID, type Artifact } from "@/features/notebooks/notebook";
import type { Notebook } from "@/features/notebooks/notebook-state";
import { checkLock, lockStateQuery } from "@/features/security/lock";
import { UnlockPad } from "@/features/security/unlock-pad";
import { DatabaseSettings } from "./database";
import { printNote, saveNoteAsPdf } from "./note-pdf";
import { SmartFolderDialog, smartQuery } from "./smart-folder";

type Props = {
	notebook: Notebook;
	artifact: Artifact;
	/** Makes a note or a folder inside this row. */
	onAdd: (kind: "file" | "folder") => void;
};

/** The options menu and the add button that appear at the end of a row. */
export function NotebookRowActions({ notebook, artifact, onAdd }: Props) {
	const [databaseOpen, setDatabaseOpen] = useState(false);
	const [bookOpen, setBookOpen] = useState(false);
	const [smartOpen, setSmartOpen] = useState(false);
	const navigate = useNavigate();
	const lock = useQuery(lockStateQuery);
	const [unlocking, setUnlocking] = useState(false);
	const { id, name } = artifact;
	const fixed = id === ALL_NOTES_ID;

	return (
		<div className="absolute inset-y-0 inset-e-1 flex items-center gap-0.5 opacity-0 transition-opacity group-has-focus-visible/row:opacity-100 group-hover/row:opacity-100 has-data-[state=open]:opacity-100 max-md:opacity-100">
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
						{artifact.kind === "folder" && (
							<DropdownMenuItem
								value="database"
								onSelect={() => setDatabaseOpen(true)}
							>
								{artifact.database ? "Database settings" : "Set up database…"}
							</DropdownMenuItem>
						)}
						{artifact.kind === "folder" && !artifact.sensitive && (
							<DropdownMenuItem
								value="smart"
								onSelect={() => setSmartOpen(true)}
							>
								{smartQuery(artifact)
									? "Smart folder rule…"
									: "Make a smart folder…"}
							</DropdownMenuItem>
						)}
						{artifact.kind === "folder" && (
							<DropdownMenuItem value="book" onSelect={() => setBookOpen(true)}>
								{artifact.book ? "Book details" : "Make this a book…"}
							</DropdownMenuItem>
						)}
						<DropdownMenuItem
							value="pin"
							onSelect={() => {
								void notebook.setPinned(id, !artifact.pinned);
							}}
						>
							{artifact.pinned ? "Unpin" : "Pin to top"}
						</DropdownMenuItem>
						{artifact.kind === "file" && (
							<DropdownMenuItem
								value="sensitive"
								disabled={notebook.sensitivePending}
								onSelect={() => {
									void notebook.setSensitive(id, !artifact.sensitive);
								}}
							>
								{artifact.sensitive
									? "Remove sensitive marking"
									: "Mark sensitive"}
							</DropdownMenuItem>
						)}
						{artifact.kind === "folder" && (
							<DropdownMenuItem
								value="lock-folder"
								disabled={notebook.sensitivePending}
								onSelect={() => {
									if (artifact.sensitive && lock.data?.kind) setUnlocking(true);
									else void notebook.setSensitive(id, !artifact.sensitive);
								}}
							>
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
								Duplicate
							</DropdownMenuItem>
						)}
						{artifact.kind === "file" && (
							<DropdownMenuItem
								value="pdf"
								onSelect={() => {
									void saveNoteAsPdf(name, () =>
										navigate({ to: "/note/$id", params: { id } }),
									);
								}}
							>
								Save as PDF…
							</DropdownMenuItem>
						)}
						{artifact.kind === "file" && (
							<DropdownMenuItem
								value="print"
								onSelect={() => {
									void printNote(() =>
										navigate({ to: "/note/$id", params: { id } }),
									);
								}}
							>
								Print…
							</DropdownMenuItem>
						)}
						<DropdownMenuItem
							value="rename"
							onSelect={() => notebook.startEditing(id)}
						>
							<RenameIcon className="size-4" />
							Rename
						</DropdownMenuItem>
						<DropdownMenuItem
							value="delete"
							onSelect={() => notebook.askDelete(artifact)}
						>
							<TrashIcon className="size-4" />
							Delete
						</DropdownMenuItem>
					</DropdownMenuContent>
				</DropdownMenu>
			)}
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
						onSelect={() => onAdd("folder")}
					>
						<FolderAddIcon className="size-4" />
						New folder
					</DropdownMenuItem>
				</DropdownMenuContent>
			</DropdownMenu>
			{smartOpen && (
				<SmartFolderDialog
					folder={artifact}
					onClose={() => setSmartOpen(false)}
				/>
			)}
			{bookOpen && (
				<BookSetup folder={artifact} onClose={() => setBookOpen(false)} />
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
