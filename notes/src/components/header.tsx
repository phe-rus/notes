import { cn } from "@passui/react/cn";
import type { PropsWithChildren, ReactNode } from "react";

/**
 * The bar above a page or a list: exactly 48px, the name at the start and
 * never centered, actions at the far end. On desktop it is also the window's
 * drag handle, since the native title bar is off.
 */
export function Header({
	actions,
	children,
}: PropsWithChildren<{ actions?: ReactNode }>) {
	return (
		<header
			data-tauri-drag-region
			className={cn("flex h-12 shrink-0 items-center gap-1 px-3 select-none")}
		>
			{children}
			<div
				data-tauri-drag-region
				className={cn("ms-auto flex shrink-0 items-center gap-1")}
			>
				{actions}
			</div>
		</header>
	);
}
