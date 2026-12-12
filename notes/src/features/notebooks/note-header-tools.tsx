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
import { Button } from "@passui/react/button";
import { cn } from "@passui/react/cn";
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
	Popover,
	PopoverContent,
	PopoverDescription,
	PopoverTitle,
	PopoverTrigger,
} from "@passui/react/popover";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetTitle,
} from "@passui/react/sheet";
import { Text } from "@passui/react/text";
import { useMediaQuery } from "@passui/react/use-media-query";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { formatWhen } from "@/lib/format-age";
import { invokeCommand } from "@/lib/platform";
import { NoteHistory } from "./note-history";
import { printNote, saveNoteAsPdf } from "./note-pdf";
import { NotePublishing } from "./note-publishing";
import { type Artifact, refreshNotebook } from "./notebook";
import type { Notebook } from "./notebook-state";

const ROUND = "size-7! rounded-full";
/** On a phone the header buttons are the round white ones the boards draw. */
const PHONE_ROUND =
	"max-md:size-9! max-md:bg-paper max-md:shadow-[0_0_0_0.5px_rgba(40,30,0,0.14),0_2px_8px_rgba(40,30,0,0.08)]";

/**
 * The right end of a note's header, in the order a person reaches for it: when
 * it last changed, Share, Pin, History, and a "…" menu for everything else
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
		document.addEventListener("focusout", () => setTimeout(check, 0));
		return () => {
			document.removeEventListener("focusin", check);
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
	const client = useQueryClient();
	const look = useMutation({
		mutationFn: (change: { width?: string; small?: string }) =>
			invokeCommand("set_look", { args: { id: note.id, ...change } }),
		onSuccess: () => refreshNotebook(client),
	});
	const width = ["narrow", "wide"].includes(
		String(note.props["notables:width"]),
	)
		? String(note.props["notables:width"])
		: "";
	const small = note.props["notables:small"] === "1";
	const words = note.text.trim() ? note.text.trim().split(/\s+/).length : 0;
	const reopen = () => navigate({ to: "/note/$id", params: { id: note.id } });
	const phone = useMediaQuery("(max-width: 767px)");
	const [shareOpen, setShareOpen] = useState(false);
	const writing = useWriting(phone);

	return (
		<span className="flex items-center gap-1.5">
			{writing && (
				<IconButton
					label="Done"
					className="order-last size-9! rounded-full bg-accent! text-white! shadow-[0_0_0_0.5px_rgba(40,30,0,0.14),0_2px_8px_rgba(40,30,0,0.08)]"
					onPointerDown={(e) => e.preventDefault()}
					onClick={() => (document.activeElement as HTMLElement | null)?.blur()}
				>
					<CheckIcon />
				</IconButton>
			)}
			<span
				className={cn(
					"flex items-center gap-1",
					writing &&
						"rounded-full bg-paper p-0.5 shadow-[0_0_0_0.5px_rgba(40,30,0,0.14),0_2px_8px_rgba(40,30,0,0.08)]",
				)}
			>
				{writing && (
					<IconButton
						label="Undo"
						className={cn(ROUND, "max-md:size-8!")}
						onPointerDown={(e) => e.preventDefault()}
						onClick={undoLast}
					>
						<UndoIcon />
					</IconButton>
				)}
				<Text
					as="span"
					size="caption2"
					tone="tertiary"
					className="me-1.5 tabular-nums max-lg:hidden"
				>
					Edited {formatWhen(note.updatedAt, Date.now())}
				</Text>
				{phone && (
					<>
						<Button
							variant="secondary"
							size="xs"
							aria-label="Share"
							className={cn(
								"rounded-full bg-accent-soft! px-3.5 text-accent-text! max-md:p-0",
								writing
									? "order-1 max-md:size-8!"
									: "max-md:size-9! max-md:shadow-[0_0_0_0.5px_rgba(40,30,0,0.14),0_2px_8px_rgba(40,30,0,0.08)]",
							)}
							onClick={() => setShareOpen(true)}
						>
							<ShareIcon aria-hidden className="size-5" />
						</Button>
						<Sheet
							open={shareOpen}
							side="bottom"
							onOpenChange={({ open }) => setShareOpen(open)}
						>
							<SheetContent className="max-h-[85dvh]! gap-2 px-4 [&>*]:[zoom:1.15]">
								<SheetTitle className="text-title2!">Share</SheetTitle>
								<SheetDescription className="sr-only">
									{note.name}
								</SheetDescription>
								<NotePublishing sensitive={note.sensitive} />
							</SheetContent>
						</Sheet>
					</>
				)}
				{!phone && (
					<Popover placement="bottom-end">
						<PopoverTrigger
							render={
								<Button
									variant="secondary"
									size="xs"
									className="rounded-full bg-accent-soft! px-3.5 text-accent-text! max-md:size-9! max-md:p-0 max-md:shadow-[0_0_0_0.5px_rgba(40,30,0,0.14),0_2px_8px_rgba(40,30,0,0.08)]"
								/>
							}
						>
							<span className="max-md:sr-only">Share</span>
							<ShareIcon aria-hidden className="size-5 md:hidden" />
						</PopoverTrigger>
						<PopoverContent className="grid w-68! max-w-[calc(100vw-2rem)] gap-1.5 rounded-lg! p-2! [--squircle-radius:0.5rem]!">
							<PopoverTitle className="px-1 text-subheadline! font-semibold!">
								Share
							</PopoverTitle>
							<PopoverDescription className="sr-only">
								{note.name}
							</PopoverDescription>
							<NotePublishing sensitive={note.sensitive} />
						</PopoverContent>
					</Popover>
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
					className={cn(ROUND, writing ? "max-md:size-8!" : PHONE_ROUND)}
				/>
				<DropdownMenu placement="bottom-end">
					<DropdownMenuTrigger
						render={
							<IconButton
								label="More"
								className={cn(
									ROUND,
									writing ? "order-2 max-md:size-8!" : PHONE_ROUND,
								)}
							/>
						}
					>
						<MoreIcon />
					</DropdownMenuTrigger>
					<DropdownMenuContent className="min-w-52">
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
										["", "Standard page"],
										["wide", "Wide page"],
									] as const
								).map(([value, label]) => (
									<DropdownMenuItem
										key={label}
										value={`width-${value}`}
										className="justify-between gap-3"
										onSelect={() => look.mutate({ width: value })}
									>
										{label}
										{width === value && <CheckIcon className="size-4" />}
									</DropdownMenuItem>
								))}
								<DropdownMenuSeparator />
								<DropdownMenuItem
									value="small"
									className="justify-between gap-3"
									onSelect={() => look.mutate({ small: small ? "" : "1" })}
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
