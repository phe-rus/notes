import { Button } from "@passui/react/button";
import { cn } from "@passui/react/cn";
import { Tooltip, TooltipContent, TooltipTrigger } from "@passui/react/tooltip";
import type { ComponentProps } from "react";
import { type Tier, useScale } from "../hooks/use-scale";

type Props = Omit<
	ComponentProps<typeof Button>,
	"variant" | "size" | "aria-label"
> & {
	/** What it does. It is the tooltip and the accessible name, since there is no text. */
	label: string;
	/** Where it sits, which sets its size and icon. Without one it keeps the plain PassUI size. */
	tier?: Tier;
	/** How far the tooltip stands off, for a bar that has another row above it. */
	tipOffset?: number;
	/** A PassUI Button variant: ghost unless this is the bar's main action (accent) or a live or destructive one (destructive). */
	variant?: "ghost" | "secondary" | "accent" | "destructive";
};

/** A ghost icon `Button` that names itself in a tooltip, the one way icon-only actions look. */
export function IconButton({
	label,
	tier,
	tipOffset,
	variant = "ghost",
	className,
	...props
}: Props) {
	const scale = useScale(tier ?? "inline");

	return (
		<Tooltip offset={tipOffset}>
			<TooltipTrigger
				render={
					<Button
						variant={variant}
						size={tier ? scale.icon : "icon-sm"}
						aria-label={label}
						className={cn(
							tier && [
								scale.glyph,
								variant === "ghost" && tier !== "inline" && "text-label",
							],
							variant === "ghost" &&
								(tier === "tool"
									? "text-label-secondary! hover:bg-accent/10! hover:text-accent-text! aria-pressed:text-accent-text! data-[state=open]:bg-accent/10! data-[state=open]:text-accent-text! data-[popup-open]:bg-accent/10! data-[popup-open]:text-accent-text!"
									: "hover:bg-accent-soft! hover:text-accent-text! aria-pressed:bg-accent-soft aria-pressed:text-accent-text data-[state=open]:bg-accent-soft data-[state=open]:text-accent-text data-[popup-open]:bg-accent-soft data-[popup-open]:text-accent-text"),
							className,
						)}
						{...props}
					/>
				}
			/>
			<TooltipContent>{label}</TooltipContent>
		</Tooltip>
	);
}

/** Ghost tools use the same accent tint when hovered, pressed, or open. */
export const LENS =
	"rounded-full text-label-secondary! hover:bg-accent/10! hover:text-accent-text! aria-pressed:text-accent-text! data-[state=open]:bg-accent/10! data-[state=open]:text-accent-text! data-[popup-open]:bg-accent/10! data-[popup-open]:text-accent-text!";
