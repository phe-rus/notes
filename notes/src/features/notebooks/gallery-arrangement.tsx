import { GridIcon } from "@passui/icons/grid";
import { Button } from "@passui/react/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@passui/react/dropdown-menu";
import { useSelector } from "@tanstack/react-store";
import { preferences, setPreference } from "@/features/settings/preferences";

export function GalleryArrangement() {
	const order = useSelector(preferences, (prefs) => prefs.galleryOrder);
	return (
		<DropdownMenu placement="bottom-end">
			<DropdownMenuTrigger
				render={
					<Button variant="ghost" size="icon-xs" aria-label="Arrange gallery" />
				}
			>
				<GridIcon />
			</DropdownMenuTrigger>
			<DropdownMenuContent>
				<DropdownMenuItem
					value="manual"
					onSelect={() => setPreference("galleryOrder", "manual")}
				>
					{order === "manual" ? "✓ " : ""}Manual
				</DropdownMenuItem>
				<DropdownMenuItem
					value="newest"
					onSelect={() => setPreference("galleryOrder", "newest")}
				>
					{order === "newest" ? "✓ " : ""}Newest first
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
