import { cn } from "@passui/react/cn";
import type { PropsWithChildren } from "react";

/**
 * The desktop window: a rounded squircle on the sidebar surface, square when
 * maximized and edge to edge on a phone. Every top level layout sits in one.
 */
export function WindowFrame({ children }: PropsWithChildren) {
	return (
		<div
			className={cn(
				"relative flex h-dvh overflow-hidden bg-sidebar text-label md:h-screen",
				"md:rounded-3xl md:[corner-shape:squircle] md:ring-[0.5px] md:ring-separator",
				"md:in-data-[maximized]:rounded-none md:in-data-[maximized]:ring-0",
			)}
		>
			{children}
		</div>
	);
}
