import { pickImages } from "@notables/kernel/utils/blobs";
import { ImageIcon } from "@passui/icons/image";
import { cn } from "@passui/react/cn";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@passui/react/dropdown-menu";
import type { ReactNode } from "react";

/** Fields without their own box: the card they sit in is the box. Value text reads on the right. */
export const BARE =
	"h-8! min-h-0 rounded-none! bg-transparent! px-0! shadow-none! text-subheadline!";
export const BARE_SELECT =
	"w-auto! max-w-56 [&_button]:h-8 [&_button]:w-auto [&_button]:bg-transparent! [&_button]:px-0 [&_button]:text-subheadline! [&_button]:text-label-secondary";

/** A rounded card holding rows, as a grouped list in Settings does. */
export function Group({ children }: { children: ReactNode }) {
	return (
		<div className="divide-y divide-separator/50 overflow-hidden rounded-2xl bg-fill/45">
			{children}
		</div>
	);
}

/** One row: the name on the left, the value on the right. `stack` puts the value under the name. */
export function Row({
	label,
	stack,
	children,
}: {
	label: string;
	stack?: boolean;
	children: ReactNode;
}) {
	return (
		<div
			className={cn(
				"flex gap-4 px-4",
				stack
					? "flex-col gap-1.5! py-3"
					: "min-h-11 items-center justify-between",
			)}
		>
			<span className="shrink-0 text-subheadline text-label">{label}</span>
			<div
				className={cn("min-w-0", stack ? "w-full" : "flex grow justify-end")}
			>
				{children}
			</div>
		</div>
	);
}

/**
 * A cover you can change: click it to choose a picture from the computer, or go back to the
 * generated one. Used for the book and for any group inside it.
 */
export function CoverPicker({
	label,
	hasImage,
	onPick,
	onClear,
	children,
}: {
	label: string;
	hasImage: boolean;
	onPick: (blobId: string) => void;
	onClear: () => void;
	children: ReactNode;
}) {
	return (
		<DropdownMenu placement="bottom-start">
			<DropdownMenuTrigger
				render={
					<button
						type="button"
						aria-label={label}
						className="group/cover relative shrink-0 cursor-pointer rounded-lg"
					/>
				}
			>
				{children}
				<span className="absolute inset-0 flex items-center justify-center rounded-[inherit] bg-black/35 text-white opacity-0 transition-opacity group-hover/cover:opacity-100 group-focus-visible/cover:opacity-100">
					<ImageIcon className="size-4" />
				</span>
			</DropdownMenuTrigger>
			<DropdownMenuContent>
				<DropdownMenuItem
					value="choose"
					onSelect={async () => {
						const picked = await pickImages(false);
						if (picked?.[0]) onPick(picked[0].blobId);
					}}
				>
					<ImageIcon className="size-4" />
					Choose image…
				</DropdownMenuItem>
				{hasImage && (
					<DropdownMenuItem value="clear" onSelect={onClear}>
						Use the generated cover
					</DropdownMenuItem>
				)}
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
