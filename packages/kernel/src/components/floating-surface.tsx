import { cn } from "@passui/react/cn";
import { motion } from "motion/react";
import type { ComponentProps } from "react";
import { surfaceMotion } from "../utils/motion";

type Props = ComponentProps<typeof motion.div> & {
	/** Which side of its anchor it arrives from. */
	from?: "above" | "below";
};

/**
 * A raised bar over the page: a solid surface with a hairline and one soft
 * shadow, the same card the slash menu is. No blur, no glass. Tool bars all
 * use it; it arrives and leaves with the surface motion, so put it inside an
 * AnimatePresence.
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
				"rounded-full border border-separator/70 bg-elevated p-1.5",
				"shadow-[0_8px_24px_-8px_rgb(17_24_39/0.12),0_2px_6px_-2px_rgb(17_24_39/0.08)]",
				className,
			)}
			{...props}
		/>
	);
}
