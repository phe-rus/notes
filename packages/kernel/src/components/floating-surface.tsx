import { cn } from "@passui/react/cn";
import { motion } from "motion/react";
import type { ComponentProps } from "react";
import { surfaceMotion } from "../utils/motion";

type Props = ComponentProps<typeof motion.div> & {
	/** Which side of its anchor it arrives from. */
	from?: "above" | "below";
};

/**
 * The one floating bar: elevated, a hairline ring, the floating shadow. Tool
 * bars and the handwriting bar are all this, so they read as one family. It
 * arrives and leaves with the surface motion; put it inside an AnimatePresence.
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
				"rounded-full bg-elevated p-1 shadow-floating ring-[0.5px] ring-separator",
				className,
			)}
			{...props}
		/>
	);
}
