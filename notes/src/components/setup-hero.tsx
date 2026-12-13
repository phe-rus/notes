import { motion } from "motion/react";
import type { ReactNode } from "react";

type Props = { children: ReactNode };

export function SetupHero({ children }: Props) {
	return (
		<motion.div
			initial={{ scale: 0.8, opacity: 0 }}
			animate={{ scale: 1, opacity: 1 }}
			transition={{ type: "spring", stiffness: 300, damping: 22, delay: 0.08 }}
			className="grid size-24 place-items-center rounded-full bg-accent-soft text-accent [&_svg]:size-11"
		>
			{children}
		</motion.div>
	);
}
