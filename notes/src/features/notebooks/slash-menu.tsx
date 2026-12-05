import { cn } from "@passui/react/cn";
import { Text } from "@passui/react/text";
import type { SlashCommand } from "@/features/notebooks/slash-commands";

type Props = {
	items: SlashCommand[];
	active: number;
	/** Screen position of the caret: the menu opens just below it. */
	x: number;
	y: number;
	onPick: (item: SlashCommand) => void;
	onHover: (index: number) => void;
};

/** The list that opens when you type "/" on an empty line. */
export function SlashMenu({ items, active, x, y, onPick, onHover }: Props) {
	if (items.length === 0) return null;

	return (
		<div
			role="listbox"
			aria-label="Insert a block"
			style={{ left: x, top: y + 8 }}
			className="fixed z-30 max-h-72 w-60 overflow-y-auto rounded-2xl bg-elevated p-1.5 shadow-floating ring-[0.5px] ring-separator"
		>
			{items.map((item, index) => (
				<button
					key={item.label}
					type="button"
					role="option"
					aria-selected={index === active}
					// Keep the caret in the note while clicking.
					onMouseDown={(event) => event.preventDefault()}
					onClick={() => onPick(item)}
					onMouseEnter={() => onHover(index)}
					className={cn(
						"flex w-full flex-col rounded-lg px-2.5 py-1.5 text-start",
						index === active && "bg-fill",
					)}
				>
					<Text as="span" size="subheadline" weight="medium">
						{item.label}
					</Text>
					<Text as="span" size="caption" tone="secondary">
						{item.hint}
					</Text>
				</button>
			))}
		</div>
	);
}
