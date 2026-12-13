import { ChevronRightIcon } from "@passui/icons/chevron-right";
import { cn } from "@passui/react/cn";
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "@passui/react/collapsible";
import { SidebarGroup } from "@passui/react/sidebar";
import { Text } from "@passui/react/text";
import { type ReactNode, useState } from "react";

const key = (id: string) => `notables:section-${id}`;

/**
 * One section of the Library (Notebook, Recents, Tags, Pinned): a title you can press to fold the
 * section away, an optional action at the far end, and a fold that is remembered between launches.
 * The title stays at the top while its rows scroll beneath it.
 */
export function NotebookSection({
	id,
	title,
	action,
	className,
	children,
}: {
	id: string;
	title: string;
	action?: ReactNode;
	className?: string;
	children: ReactNode;
}) {
	const [shown, setShown] = useState(
		() => localStorage.getItem(key(id)) !== "folded",
	);
	const show = (next: boolean) => {
		setShown(next);
		localStorage.setItem(key(id), next ? "open" : "folded");
	};

	return (
		<SidebarGroup className={cn(className, shown && "pb-1")}>
			<Collapsible open={shown} onOpenChange={show}>
				{/* data-sticky-head tells the scroll fade how tall the title is, so it is never faded. */}
				<div
					data-sticky-head=""
					className="sticky top-0 z-10 flex min-h-7 items-center justify-between bg-(--window) ps-2"
				>
					<CollapsibleTrigger
						className="-ms-1 flex items-center gap-1 rounded-md py-0.5 ps-1 pe-1.5 text-start"
						aria-label={`${shown ? "Collapse" : "Expand"} ${title}`}
					>
						<Text
							as="h2"
							size="caption"
							tone="secondary"
							weight="medium"
							className="max-md:text-footnote! max-md:font-semibold!"
						>
							{title}
						</Text>
						<ChevronRightIcon
							aria-hidden
							className={cn(
								"size-3 text-label-tertiary transition-transform",
								shown && "rotate-90",
							)}
						/>
					</CollapsibleTrigger>
					{action}
				</div>
				<CollapsibleContent>{children}</CollapsibleContent>
			</Collapsible>
		</SidebarGroup>
	);
}
