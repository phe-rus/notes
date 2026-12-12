import { PlusSignIcon } from "@passui/icons/plus-sign";
import { cn } from "@passui/react/cn";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@passui/react/dropdown-menu";
import type { ReactNode } from "react";

export function AddButton({
	label,
	style,
	ours,
	onClick,
}: {
	label: string;
	style: React.CSSProperties;
	ours: { onMouseEnter: () => void; onMouseLeave: () => void };
	onClick: () => void;
}) {
	return (
		<button
			type="button"
			aria-label={label}
			title={label}
			style={style}
			{...ours}
			onMouseDown={(event) => event.preventDefault()}
			onClick={onClick}
			className="fixed z-20 grid size-5 place-items-center rounded-full bg-fill text-label-tertiary outline-none transition-colors hover:bg-accent-soft hover:text-accent-text [&_svg]:size-3"
		>
			<PlusSignIcon />
		</button>
	);
}

export function Item({
	icon,
	disabled,
	danger,
	onSelect,
	children,
}: {
	icon: ReactNode;
	disabled?: boolean;
	/** Marks what removes or empties something, in the destructive colour. */
	danger?: boolean;
	onSelect: () => void;
	children: ReactNode;
}) {
	return (
		<DropdownMenuItem
			value={String(children)}
			disabled={disabled}
			className={cn(
				"gap-2 text-footnote! [&_svg]:size-4",
				danger && "text-danger! data-[highlighted]:bg-danger/15!",
			)}
			onSelect={onSelect}
		>
			{icon}
			{children}
		</DropdownMenuItem>
	);
}

/** A small pill of three dots on the edge of the table: the handle of a column or a row. */
export function Grip({
	label,
	vertical,
	style,
	ours,
	onOpenChange,
	children,
}: {
	label: string;
	vertical: boolean;
	style: React.CSSProperties;
	ours: { onMouseEnter: () => void; onMouseLeave: () => void };
	onOpenChange: (details: { open: boolean }) => void;
	children: ReactNode;
}) {
	return (
		<div className="fixed z-20" style={style} {...ours}>
			<DropdownMenu placement="bottom-start" onOpenChange={onOpenChange}>
				<DropdownMenuTrigger
					render={
						<button
							type="button"
							aria-label={`${label} options`}
							onMouseDown={(event) => event.preventDefault()}
							className={cn(
								"grid place-items-center rounded-full bg-fill text-xs leading-none tracking-[0.05em] text-label-tertiary outline-none transition-colors hover:bg-accent-soft hover:text-accent-text data-[state=open]:bg-accent-soft data-[state=open]:text-accent-text",
								vertical ? "h-8 w-[0.8125rem]" : "h-[0.8125rem] w-8",
							)}
						/>
					}
				>
					<span
						aria-hidden
						className={cn(
							vertical && "tracking-widest [writing-mode:vertical-rl]",
						)}
					>
						···
					</span>
				</DropdownMenuTrigger>
				<DropdownMenuContent>{children}</DropdownMenuContent>
			</DropdownMenu>
		</div>
	);
}
