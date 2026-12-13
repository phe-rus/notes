import { ChevronRightIcon } from "@passui/icons/chevron-right";
import { cn } from "@passui/react/cn";
import type { ReactNode } from "react";

type Props = {
	icon: ReactNode;
	name: string;
	count?: number | string;
	danger?: boolean;
	/** No chevron at the end, for rows that only show something. */
	plain?: boolean;
	children?: ReactNode;
};

export function HomeRow({ icon, name, count, danger, plain, children }: Props) {
	return (
		<span
			className={cn(
				"flex h-11 items-center gap-2.5 px-2.5 font-normal text-body text-label",
				danger && "text-danger",
			)}
		>
			<span className={cn("flex shrink-0", !danger && "text-accent-text")}>
				{icon}
			</span>
			<span className="min-w-0 grow truncate">{name}</span>
			{children}
			{count !== undefined && (
				<span className="text-caption text-label-secondary tabular-nums">
					{count}
				</span>
			)}
			{!plain && (
				<ChevronRightIcon className="size-4 shrink-0 text-label-tertiary" />
			)}
		</span>
	);
}
