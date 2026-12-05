import { cn } from "@passui/react/cn";
import type { PropsWithChildren } from "react";

/**
 * The window: PassUI's default page background, and in the desktop app a
 * squircle with an edge of its own (a dark hairline outside, a light one inside)
 * and PassUI's floating shadow, so it reads over any background, even its own colour.
 * The shadow needs a little transparent room around the frame; maximized, the
 * room, the shadow and the corners all go. Every top level layout sits in one.
 */
export function WindowFrame({ children }: PropsWithChildren) {
	return (
		<div className="h-dvh in-data-[desktop]:p-2 in-data-[maximized]:p-0">
			<div
				className={cn(
					"relative flex h-full overflow-hidden bg-background text-label",
					"in-data-[desktop]:squircle in-data-[desktop]:[--squircle-radius:0.75rem] window-edge",
					"in-data-[maximized]:[--squircle-radius:0px] in-data-[maximized]:shadow-none",
				)}
			>
				{children}
			</div>
		</div>
	);
}
