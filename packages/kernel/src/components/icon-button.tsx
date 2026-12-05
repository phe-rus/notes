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
	/** Neutral by default; accent marks the one creative action in a bar, danger a thing that is running or destructive. */
	tone?: "neutral" | "accent" | "danger";
};

/** Hover lifts a tool a touch and tints it toward its tone; a press sinks it. PassUI's own duration and curve. */
const TOOL_MOTION =
	"transition-[transform,background-color,color] duration-(--duration-fast) ease-(--ease-standard) hover:scale-110 active:scale-90 motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:active:scale-100";

const TONES = {
	neutral: "hover:bg-fill hover:text-accent-text",
	accent: "bg-accent-soft text-accent-text hover:bg-accent/20",
	danger: "bg-danger/15 text-danger hover:bg-danger/25",
} as const;

/** A ghost icon `Button` that names itself in a tooltip, the one way icon-only actions look. */
export function IconButton({
	label,
	tier,
	tipOffset,
	tone = "neutral",
	className,
	...props
}: Props) {
	const scale = useScale(tier ?? "inline");

	return (
		<Tooltip offset={tipOffset}>
			<TooltipTrigger
				render={
					<Button
						variant="ghost"
						size={tier ? scale.icon : "icon-sm"}
						aria-label={label}
						className={cn(
							tier && [
								scale.glyph,
								tier !== "inline" && tone === "neutral" && "text-label",
								TOOL_MOTION,
								TONES[tone],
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
