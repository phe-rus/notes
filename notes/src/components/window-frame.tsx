import { cn } from "@passui/react/cn";
import type { PropsWithChildren } from "react";

/**
 * The window: PassUI's default page background, and in the desktop app a
 * squircle with PassUI's own corners at every size, square when maximized.
 * Every top level layout sits in one.
 */
export function WindowFrame({ children }: PropsWithChildren) {
	return (
		<div
			className={cn(
				"relative flex h-dvh overflow-hidden bg-background text-label",
				"in-data-[desktop]:squircle in-data-[desktop]:[--squircle-radius:0.75rem] in-data-[desktop]:ring-[0.5px] in-data-[desktop]:ring-separator",
				"in-data-[maximized]:[--squircle-radius:0px] in-data-[maximized]:ring-0",
			)}
		>
			{children}
		</div>
	);
}
