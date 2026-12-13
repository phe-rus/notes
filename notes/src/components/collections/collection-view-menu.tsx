import { CheckIcon } from "@passui/icons/check";
import { ClockIcon } from "@passui/icons/clock";
import { DragHandleIcon } from "@passui/icons/drag-handle";
import { GridIcon } from "@passui/icons/grid";
import { ListIcon } from "@passui/icons/list";
import { MoreIcon } from "@passui/icons/more";
import { Button } from "@passui/react/button";
import { cn } from "@passui/react/cn";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@passui/react/dropdown-menu";
import { useSelector } from "@tanstack/react-store";
import type { ReactNode } from "react";
import { preferences, setPreference } from "@/features/settings/preferences";

type Props = { ordering?: boolean };

export function CollectionViewMenu({ ordering = true }: Props) {
	const order = useSelector(preferences, (prefs) => prefs.galleryOrder);
	const view = useSelector(preferences, (prefs) => prefs.collectionView);
	return (
		<DropdownMenu placement="bottom-end">
			<DropdownMenuTrigger
				render={
					<Button
						variant="ghost"
						size="icon-xs"
						aria-label="View and arrange"
						className={cn(
							"max-md:size-9! max-md:rounded-full max-md:bg-paper max-md:shadow-[0_0_0_0.5px_rgba(40,30,0,0.14),0_2px_8px_rgba(40,30,0,0.08)]",
							!ordering && "md:hidden",
						)}
					/>
				}
			>
				<GridIcon className="max-md:hidden" />
				<MoreIcon className="md:hidden" />
			</DropdownMenuTrigger>
			<DropdownMenuContent className="min-w-56 max-md:rounded-2xl max-md:p-1.5">
				<span className="contents md:hidden">
					<Choice
						value="list"
						icon={<ListIcon />}
						label="List"
						on={view === "list"}
						onSelect={() => setPreference("collectionView", "list")}
					/>
					<Choice
						value="gallery"
						icon={<GridIcon />}
						label="Gallery"
						on={view === "gallery"}
						onSelect={() => setPreference("collectionView", "gallery")}
					/>
				</span>
				{ordering && (
					<>
						<DropdownMenuSeparator />
						<Choice
							value="manual"
							icon={<DragHandleIcon />}
							label="Manual"
							on={order === "manual"}
							onSelect={() => setPreference("galleryOrder", "manual")}
						/>
						<Choice
							value="newest"
							icon={<ClockIcon />}
							label="Newest first"
							on={order === "newest"}
							onSelect={() => setPreference("galleryOrder", "newest")}
						/>
					</>
				)}
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

/** One choice in the menu: its icon, its name, and a tick at the end when it is the one in use. */
function Choice({
	value,
	icon,
	label,
	on,
	onSelect,
}: {
	value: string;
	icon: ReactNode;
	label: string;
	on: boolean;
	onSelect: () => void;
}) {
	return (
		<DropdownMenuItem
			value={value}
			className="justify-between gap-6 max-md:min-h-11 max-md:text-subheadline"
			onSelect={onSelect}
		>
			<span className="flex items-center gap-2.5 [&_svg]:size-[18px] [&_svg]:text-label-secondary">
				{icon}
				{label}
			</span>
			{on && <CheckIcon className="size-4 text-accent" />}
		</DropdownMenuItem>
	);
}
