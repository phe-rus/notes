import { cn } from "@passui/react/cn";
import type { PropsWithChildren, ReactNode } from "react";

/**
 * The bar above a page or a list: exactly 48px, the name at the start and
 * never centered, actions at the far end.
 */
export function Header({
	actions,
	children,
}: PropsWithChildren<{ actions?: ReactNode }>) {
	return (
		<header
			className={cn("flex h-12 shrink-0 items-center gap-1 px-3 select-none")}
		>
			{children}
			<div className={cn("ms-auto flex shrink-0 items-center gap-1")}>
				{actions}
			</div>
		</header>
	);
}
