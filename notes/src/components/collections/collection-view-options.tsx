import { CheckIcon } from "@passui/icons/check";
import { ClockIcon } from "@passui/icons/clock";
import { DragHandleIcon } from "@passui/icons/drag-handle";
import { GridIcon } from "@passui/icons/grid";
import { ListIcon } from "@passui/icons/list";
import {
	DropdownMenuItem,
	DropdownMenuSeparator,
} from "@passui/react/dropdown-menu";
import { useSelector } from "@tanstack/react-store";
import type { ReactNode } from "react";
import { preferences, setPreference } from "@/features/settings/preferences";

export function CollectionViewOptions({
	ordering = true,
}: {
	ordering?: boolean;
}) {
	const order = useSelector(preferences, (prefs) => prefs.galleryOrder);
	const view = useSelector(preferences, (prefs) => prefs.collectionView);
	return (
		<>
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
		</>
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
