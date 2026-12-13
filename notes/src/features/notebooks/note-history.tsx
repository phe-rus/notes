import { IconButton } from "@notables/kernel/components/icon-button";
import { CheckIcon } from "@passui/icons/check";
import { HistoryIcon } from "@passui/icons/history";
import { Button } from "@passui/react/button";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@passui/react/tabs";
import { useMediaQuery } from "@passui/react/use-media-query";
import { useEffect, useState } from "react";
import { messageOf } from "@/features/security/status";
import { toast } from "@/lib/toast";
import {
	historyRequested,
	type OutlineHeading,
	readOutline,
	useNoteHistory,
} from "./history";
import { noteFlushers } from "./note-lifecycle";
import { NoteOutline } from "./note-outline";
import { NotePublishing } from "./note-publishing";
import { NoteVersions } from "./note-versions";
import type { Artifact } from "./notebook";
import { useConcealed } from "./sensitive";

type Props = {
	note: Artifact;
	className?: string;
};

/** The canvas versions timeline, with actions on the selected checkpoint. */
export function NoteHistory({ note, className }: Props) {
	const concealed = useConcealed(note);
	const phone = useMediaQuery("(max-width: 767px)");
	const [open, setOpen] = useState(false);
	useEffect(() => {
		if (concealed) {
			setOpen(false);
			historyRequested.set(null);
		}
	}, [concealed]);
	const [outline, setOutline] = useState<OutlineHeading[]>([]);
	const onClose = () => {
		setOpen(false);
		historyRequested.set(null);
	};
	const [selected, setSelected] = useState<string | null>();
	const history = useNoteHistory({
		note,
		open: open && !concealed,
		selected,
		onRestore: onClose,
	});
	const { versions, cursor, keep, pin, restore, branch } = history;
	const busy =
		keep.isPending || pin.isPending || restore.isPending || branch.isPending;
	const error =
		versions.error ??
		cursor.error ??
		keep.error ??
		pin.error ??
		restore.error ??
		branch.error;

	const change = async (next: boolean) => {
		if (busy || concealed) return;
		if (!next) {
			onClose();
			return;
		}
		try {
			await noteFlushers.get(note.id)?.();
			setOutline(readOutline());
			setSelected(undefined);
			historyRequested.set(note.id);
			setOpen(true);
		} catch (error) {
			toast.error("Couldn’t open history", {
				description: messageOf(error),
			});
		}
	};
	const button = (
		<IconButton
			label="History"
			className={className}
			disabled={concealed}
			onPointerDown={(event) => event.preventDefault()}
		/>
	);
	const Title = phone ? SheetTitle : PopoverTitle;
	const Description = phone ? SheetDescription : PopoverDescription;
	const body = (
		<>
			<div className="flex items-center justify-between gap-2 px-1">
				<div className="min-w-0">
					<Title className="text-subheadline! font-semibold!">Details</Title>
					<Description className="sr-only">{note.name}</Description>
				</div>
				<Button
					variant="ghost"
					size="icon-sm"
					aria-label="Done"
					className="size-6! [&_svg]:size-3.5! max-md:size-9! max-md:rounded-full max-md:bg-paper"
					disabled={busy}
					onClick={onClose}
				>
					<CheckIcon />
				</Button>
			</div>
			<Tabs defaultValue="versions" variant="solid" className="gap-2!">
				<TabsList className="w-full!" aria-label="Note details">
					<TabsTrigger
						value="versions"
						className="flex-1 px-2! data-selected:font-semibold"
					>
						Versions
					</TabsTrigger>
					<TabsTrigger
						value="outline"
						className="flex-1 px-2! data-selected:font-semibold"
					>
						Outline
					</TabsTrigger>
					<TabsTrigger
						value="publishing"
						className="flex-1 px-2! data-selected:font-semibold"
					>
						Publishing
					</TabsTrigger>
				</TabsList>
				<TabsContent value="versions" className="flex flex-col gap-2">
					<NoteVersions
						note={note}
						history={history}
						onSelect={setSelected}
						busy={busy}
						error={error}
					/>
				</TabsContent>
				<TabsContent value="outline">
					<NoteOutline note={note} headings={outline} onClose={onClose} />
				</TabsContent>
				<TabsContent value="publishing">
					<NotePublishing sensitive={note.sensitive} />
				</TabsContent>
			</Tabs>
		</>
	);

	// On a phone Details rises from the bottom, as the Details boards draw it.
	if (phone) {
		return (
			<>
				<IconButton
					label="History"
					onPointerDown={(event) => event.preventDefault()}
					className={className}
					disabled={concealed}
					onClick={() => void change(true)}
				>
					<HistoryIcon />
				</IconButton>
				<Sheet
					open={open && !concealed}
					side="bottom"
					onOpenChange={({ open: next }) => void change(next)}
				>
					<SheetContent className="floating-sheet note-details">
						{body}
					</SheetContent>
				</Sheet>
			</>
		);
	}

	return (
		<Popover
			open={open && !concealed}
			placement="bottom-end"
			onOpenChange={({ open: next }) => void change(next)}
			closeOnEscape={!busy}
			closeOnInteractOutside={!busy}
		>
			<PopoverTrigger render={button}>
				<HistoryIcon />
			</PopoverTrigger>
			<PopoverContent className="grid w-80! max-w-[calc(100vw-2rem)] gap-3 rounded-2xl! p-4! [--squircle-radius:1rem]!">
				{body}
			</PopoverContent>
		</Popover>
	);
}
