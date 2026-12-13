import { cn } from "@passui/react/cn";
import type { PropsWithChildren } from "react";
import { useAppViewport } from "@/lib/use-app-viewport";

/**
 * The window: PassUI's default page background, and in the desktop app a
 * squircle with an edge of its own (a dark hairline outside, a light one inside)
 * and a compact shadow, so it reads over any background, even its own colour.
 * The shadow needs a little transparent room around the frame; maximized, the
 * room, the shadow and the corners all go. Every top level layout sits in one.
 */
export function WindowFrame({ children }: PropsWithChildren) {
	const viewport = useAppViewport();
	return (
		<div
			ref={viewport}
			data-app-window
			className="fixed inset-x-0 top-0 h-dvh overflow-hidden bg-(--window) in-data-desktop:bg-transparent in-data-desktop:p-2 in-data-maximized:p-0"
		>
			<div
				data-app-window-frame
				className={cn(
					"relative flex h-full overflow-hidden bg-(--window) text-label",
					"in-data-desktop:rounded-(--app-window-radius)",
					// A dark hairline outside and a light one inside hold the outline over its own colour.
					"in-data-desktop:shadow-[0_0_0_0.5px_rgb(0_0_0/0.28),inset_0_0_0_0.5px_rgb(255_255_255/0.7),0_3px_8px_-4px_var(--color-shadow-floating)]",
					"dark:in-data-desktop:shadow-[0_0_0_0.5px_rgb(0_0_0/0.6),inset_0_0_0_0.5px_rgb(255_255_255/0.14),0_3px_8px_-4px_var(--color-shadow-floating)]",
					"in-data-maximized:rounded-none in-data-maximized:shadow-none",
				)}
			>
				{children}
			</div>
		</div>
	);
}
