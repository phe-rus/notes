import { cn } from "@passui/react/cn";
import { motion } from "motion/react";
import type { ComponentProps } from "react";
import { surfaceMotion } from "../utils/motion";

type Props = ComponentProps<typeof motion.div> & {
	/** Which side of its anchor it arrives from. */
	from?: "above" | "below";
};

/**
 * A capsule in the sidebar's tone, so it reads as its own surface over the page
 * and never as the page's colour: blurred, a hairline rim, one soft shadow.
 * Tool bars and the handwriting bar are all this. It arrives and leaves with
 * the surface motion; put it inside an AnimatePresence.
 */
export function FloatingSurface({
	from = "below",
	className,
	...props
}: Props) {
	return (
		<motion.div
			{...surfaceMotion(from)}
			className={cn(
				"rounded-full bg-sidebar/90 p-1.5 backdrop-blur-xl backdrop-saturate-150",
				"shadow-[inset_0_0_0_0.5px_color-mix(in_srgb,var(--color-separator)_80%,transparent),0_4px_16px_-6px_rgb(0_0_0/0.16)]",
				className,
			)}
			{...props}
		/>
	);
}
