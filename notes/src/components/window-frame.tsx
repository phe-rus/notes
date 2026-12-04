import { cn } from "@passui/react/cn";
import type { PropsWithChildren } from "react";

/**
 * The window: in the desktop app a rounded squircle on the sidebar surface at
 * every size, square when maximized; in a browser or on a phone, edge to edge.
 * Every top level layout sits in one.
 */
export function WindowFrame({ children }: PropsWithChildren) {
	return (
		<div
			className={cn(
				"relative flex h-dvh overflow-hidden bg-sidebar text-label",
				"in-data-[desktop]:rounded-3xl in-data-[desktop]:[corner-shape:squircle] in-data-[desktop]:ring-[0.5px] in-data-[desktop]:ring-separator",
				"in-data-[maximized]:rounded-none in-data-[maximized]:ring-0",
			)}
		>
			{children}
		</div>
	);
}
