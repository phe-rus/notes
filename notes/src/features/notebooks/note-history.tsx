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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@passui/react/tabs";
import { toast } from "@passui/react/toast";
import { useEffect, useState } from "react";
import { messageOf } from "@/features/security/status";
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

	return (
		<Popover
			open={open && !concealed}
			placement="bottom-end"
			onOpenChange={async ({ open }) => {
				if (busy || concealed) return;
				if (!open) {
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
			}}
			closeOnEscape={!busy}
			closeOnInteractOutside={!busy}
		>
			<PopoverTrigger
				render={
					<IconButton
						label="History"
						className={className}
						disabled={concealed}
					/>
				}
			>
				<HistoryIcon />
			</PopoverTrigger>
			<PopoverContent className="grid w-68! max-w-[calc(100vw-2rem)] gap-1.5 rounded-lg! p-2! [--squircle-radius:0.5rem]!">
				<div className="flex items-center justify-between gap-2 px-1">
					<div className="min-w-0">
						<PopoverTitle className="text-subheadline! font-semibold!">
							Details
						</PopoverTitle>
						<PopoverDescription className="sr-only">
							{note.name}
						</PopoverDescription>
					</div>
					<Button
						variant="ghost"
						size="icon-sm"
						aria-label="Done"
						className="size-6! [&_svg]:size-3.5!"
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
			</PopoverContent>
		</Popover>
	);
}
