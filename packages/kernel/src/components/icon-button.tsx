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

/** What a tool in a glass bar looks like while it is on: the accent droplet PassUI draws for the current choice. */
export const LENS =
	"rounded-full aria-pressed:glass-lens aria-pressed:text-accent-text data-[state=open]:glass-lens data-[state=open]:text-accent-text";
