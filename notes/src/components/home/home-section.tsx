import { ChevronRightIcon } from "@passui/icons/chevron-right";
import { cn } from "@passui/react/cn";
import type { ReactNode } from "react";

type Props = {
	title: string;
	open: boolean;
	onToggle: () => void;
	action?: ReactNode;
	children: ReactNode;
};

export function HomeSection({
	title,
	open,
	onToggle,
	action,
	children,
}: Props) {
	return (
		<>
			<div className="flex items-center justify-between px-1 pt-2 pb-0">
				<button
					type="button"
					aria-expanded={open}
					onClick={onToggle}
					className="-ms-1 flex min-h-7 grow items-center justify-start gap-1 rounded-md px-1 text-start font-semibold text-footnote text-label-secondary"
				>
					{title}
					<ChevronRightIcon
						className={cn(
							"size-3 text-label-tertiary transition-transform",
							open && "rotate-90",
						)}
					/>
				</button>
				{action}
			</div>
			{open && children}
		</>
	);
}
