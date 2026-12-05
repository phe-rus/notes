import { CheckListIcon } from "@passui/icons/check-list";
import { GridIcon } from "@passui/icons/grid";
import { ImageIcon } from "@passui/icons/image";
import { LinkIcon } from "@passui/icons/link";
import { MicIcon } from "@passui/icons/mic";
import { PenIcon } from "@passui/icons/pen";
import { Text } from "@passui/react/text";
import { IconButton } from "@/components/icon-button";

type Props = {
	/** Starts a to-do line at the caret. The other tools wait for the block editor. */
	onChecklist: () => void;
};

/** The pill that floats at the foot of a note, as on the board. */
export function WritingTools({ onChecklist }: Props) {
	return (
		<div
			role="toolbar"
			aria-label="Writing tools"
			className="sticky bottom-5 z-10 mx-auto mt-auto flex w-fit items-center gap-1 rounded-full bg-elevated p-1.5 ring-[0.5px] ring-separator shadow-floating"
		>
			<span className="grid h-10 w-11 place-items-center rounded-full bg-accent-soft">
				<Text
					as="span"
					size="body"
					weight="semibold"
					className="text-accent-text"
				>
					Aa
				</Text>
			</span>
			<IconButton label="Checklist" onClick={onChecklist} className="size-10!">
				<CheckListIcon className="size-5" />
			</IconButton>
			<IconButton label="Table" disabled className="size-10!">
				<GridIcon className="size-5" />
			</IconButton>
			<IconButton label="Link" disabled className="size-10!">
				<LinkIcon className="size-5" />
			</IconButton>
			<IconButton label="Photo" disabled className="size-10!">
				<ImageIcon className="size-5" />
			</IconButton>
			<IconButton label="Audio" disabled className="size-10!">
				<MicIcon className="size-5" />
			</IconButton>
			<IconButton label="Markup" disabled className="size-10!">
				<PenIcon className="size-5" />
			</IconButton>
		</div>
	);
}
