import { IconButton } from "@notables/kernel/components/icon-button";
import { CheckIcon } from "@passui/icons/check";
import { DuplicateIcon } from "@passui/icons/duplicate";
import { LockIcon } from "@passui/icons/lock";
import { MoreIcon } from "@passui/icons/more";
import { PdfIcon } from "@passui/icons/pdf";
import { PinIcon } from "@passui/icons/pin";
import { PrintIcon } from "@passui/icons/print";
import { ShareIcon } from "@passui/icons/share";
import { TrashIcon } from "@passui/icons/trash";
import { UndoIcon } from "@passui/icons/undo";
import { UnlockIcon } from "@passui/icons/unlock";
import { cn } from "@passui/react/cn";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from "@passui/react/dialog";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuSub,
	DropdownMenuSubContent,
	DropdownMenuSubTrigger,
	DropdownMenuTrigger,
} from "@passui/react/dropdown-menu";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetTitle,
} from "@passui/react/sheet";
import { Text } from "@passui/react/text";
import { useMediaQuery } from "@passui/react/use-media-query";
import { useNavigate } from "@tanstack/react-router";
import { useSelector } from "@tanstack/react-store";
import { useEffect, useState } from "react";
import { preferences, setPreference } from "@/features/settings/preferences";
import { formatWhen } from "@/lib/format-age";
import { NoteHistory } from "./note-history";
import { printNote, saveNoteAsPdf } from "./note-pdf";
import { NotePublishing } from "./note-publishing";
import type { Artifact } from "./notebook";
import type { Notebook } from "./notebook-state";

const ROUND = "size-7! rounded-full";
/** On a phone the header buttons are the round white ones the boards draw. */
const PHONE_ROUND =
	"max-md:size-8! max-md:bg-paper max-md:shadow-[0_0_0_0.5px_rgba(40,30,0,0.14),0_2px_8px_rgba(40,30,0,0.08)]";

/**
 * The right end of a note's header, in the order a person reaches for it: when
 * Pin, History, and a "…" menu containing Share and the optional Done action
 * about the page (copy, export, lock, delete). One row at one size, so it
 * never crowds the title; the time hides first on a narrow window.
 */
/** True while the cursor is inside the note's text, so a phone can swap its header for the writing one. */
function useWriting(enabled: boolean) {
	const [writing, setWriting] = useState(false);
	useEffect(() => {
		if (!enabled) return;
		const check = () =>
			setWriting(
				!!document.activeElement?.closest?.('[contenteditable="true"]'),
			);
		document.addEventListener("focusin", check);
		const afterBlur = () => setTimeout(check, 0);
		document.addEventListener("focusout", afterBlur);
		return () => {
			document.removeEventListener("focusin", check);
			document.removeEventListener("focusout", afterBlur);
		};
	}, [enabled]);
	return writing && enabled;
}

/** Undo for the focused editor: the same key press the editor already listens for. */
function undoLast() {
	const root = document.activeElement;
	if (!(root instanceof HTMLElement)) return;
	root.dispatchEvent(
		new KeyboardEvent("keydown", {
			key: "z",
			code: "KeyZ",
			keyCode: 90,
			which: 90,
			ctrlKey: true,
			bubbles: true,
			cancelable: true,
		}),
	);
}

export function NoteHeaderTools({
	note,
	notebook,
}: {
	note: Artifact;
	notebook: Notebook;
}) {
	const navigate = useNavigate();
	const appearance = useSelector(preferences);
	const width = appearance.pageWidth;
	const small = appearance.pageSmallText;
	const words = note.text.trim() ? note.text.trim().split(/\s+/).length : 0;
	const reopen = () => navigate({ to: "/$id", params: { id: note.id } });
	const phone = useMediaQuery("(max-width: 767px)");
	const [shareOpen, setShareOpen] = useState(false);
	const writing = useWriting(phone);

	return (
		<span className="flex items-center gap-1.5">
			<span className="flex items-center gap-1.5">
				{writing && (
					<IconButton
						label="Undo"
						className={cn(ROUND, PHONE_ROUND)}
						onPointerDown={(e) => e.preventDefault()}
						onClick={undoLast}
					>
						<UndoIcon />
					</IconButton>
				)}
				{phone ? (
					<Sheet
						open={shareOpen}
						side="bottom"
						onOpenChange={({ open }) => setShareOpen(open)}
					>
						<SheetContent className="floating-sheet">
							<SheetTitle>Share</SheetTitle>
							<SheetDescription className="sr-only">
								{note.name}
							</SheetDescription>
							<NotePublishing sensitive={note.sensitive} />
						</SheetContent>
					</Sheet>
				) : (
					<Dialog
						open={shareOpen}
						onOpenChange={({ open }) => setShareOpen(open)}
					>
						<DialogContent className="w-[calc(100%-2rem)]! max-w-sm! rounded-3xl! p-5!">
							<DialogTitle>Share</DialogTitle>
							<DialogDescription className="sr-only">
								{note.name}
							</DialogDescription>
							<NotePublishing sensitive={note.sensitive} />
						</DialogContent>
					</Dialog>
				)}

				<IconButton
					label={note.pinned ? "Unpin" : "Pin to top"}
					aria-pressed={note.pinned}
					className={cn(
						ROUND,
						"max-md:hidden",
						note.pinned && "text-accent-text",
					)}
					onClick={() => void notebook.setPinned(note.id, !note.pinned)}
				>
					<PinIcon />
				</IconButton>
				<NoteHistory
					key={note.id}
					note={note}
					className={cn(ROUND, PHONE_ROUND)}
				/>
				<DropdownMenu placement="bottom-end">
					<DropdownMenuTrigger
						render={
							<IconButton
								label="More"
								className={cn(ROUND, PHONE_ROUND)}
								onMouseDown={(event) => event.preventDefault()}
							/>
						}
					>
						<MoreIcon />
					</DropdownMenuTrigger>
					<DropdownMenuContent className="min-w-52">
						<DropdownMenuItem value="share" onSelect={() => setShareOpen(true)}>
							<ShareIcon className="size-4" />
							Share
						</DropdownMenuItem>
						{!note.sensitive && (
							<DropdownMenuItem
								value="duplicate"
								onSelect={() => void notebook.duplicate(note.id)}
							>
								<DuplicateIcon className="size-4" />
								Duplicate
							</DropdownMenuItem>
						)}
						<DropdownMenuItem
							value="pdf"
							onSelect={() => void saveNoteAsPdf(note.name, reopen)}
						>
							<PdfIcon className="size-4" />
							Save as PDF…
						</DropdownMenuItem>
						<DropdownMenuItem
							value="print"
							onSelect={() => void printNote(reopen)}
						>
							<PrintIcon className="size-4" />
							Print…
						</DropdownMenuItem>
						<DropdownMenuSeparator />
						<DropdownMenuSub placement="left-start">
							<DropdownMenuSubTrigger className="rounded-lg opacity-100!">
								Appearance
							</DropdownMenuSubTrigger>
							<DropdownMenuSubContent className="min-w-44">
								{(
									[
										["narrow", "Narrow page"],
										["standard", "Standard page"],
										["wide", "Wide page"],
									] as const
								).map(([value, label]) => (
									<DropdownMenuItem
										key={label}
										value={`width-${value}`}
										className="justify-between gap-3"
										onSelect={() => setPreference("pageWidth", value)}
									>
										{label}
										{width === value && <CheckIcon className="size-4" />}
									</DropdownMenuItem>
								))}
								<DropdownMenuSeparator />
								<DropdownMenuItem
									value="small"
									className="justify-between gap-3"
									onSelect={() => setPreference("pageSmallText", !small)}
								>
									Small text
									{small && <CheckIcon className="size-4" />}
								</DropdownMenuItem>
							</DropdownMenuSubContent>
						</DropdownMenuSub>
						<DropdownMenuItem
							value="sensitive"
							disabled={notebook.sensitivePending}
							onSelect={() =>
								void notebook.setSensitive(note.id, !note.sensitive)
							}
						>
							{note.sensitive ? (
								<UnlockIcon className="size-4" />
							) : (
								<LockIcon className="size-4" />
							)}
							{note.sensitive ? "Unlock this note" : "Lock this note"}
						</DropdownMenuItem>
						<DropdownMenuItem
							value="delete"
							className="text-danger! data-[highlighted]:bg-danger/15!"
							onSelect={() => notebook.askDelete(note)}
						>
							<TrashIcon className="size-4" />
							Move to Recently deleted
						</DropdownMenuItem>
						<DropdownMenuSeparator />
						{phone && (
							<DropdownMenuItem
								value="done"
								onSelect={() => {
									document
										.querySelector<HTMLElement>('[aria-label="Note text"]')
										?.blur();
									(document.activeElement as HTMLElement | null)?.blur();
								}}
							>
								<CheckIcon className="size-4" />
								Done
							</DropdownMenuItem>
						)}
						<div className="grid gap-0.5 px-3 py-1.5">
							<Text size="caption2" tone="tertiary">
								Last edited {formatWhen(note.updatedAt, Date.now())}
							</Text>
							<Text size="caption2" tone="tertiary">
								{words.toLocaleString()} {words === 1 ? "word" : "words"}
							</Text>
						</div>
					</DropdownMenuContent>
				</DropdownMenu>
			</span>
		</span>
	);
}
