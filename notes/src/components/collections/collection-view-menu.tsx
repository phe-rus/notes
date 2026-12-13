import { GridIcon } from "@passui/icons/grid";
import { MoreIcon } from "@passui/icons/more";
import { Button } from "@passui/react/button";
import { cn } from "@passui/react/cn";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuTrigger,
} from "@passui/react/dropdown-menu";
import { CollectionViewOptions } from "./collection-view-options";

type Props = { ordering?: boolean };

export function CollectionViewMenu({ ordering = true }: Props) {
	return (
		<DropdownMenu placement="bottom-end">
			<DropdownMenuTrigger
				render={
					<Button
						variant="ghost"
						size="icon-xs"
						aria-label="View and arrange"
						className={cn(
							"max-md:size-8! max-md:rounded-full max-md:bg-paper max-md:shadow-[0_0_0_0.5px_rgba(40,30,0,0.14),0_2px_8px_rgba(40,30,0,0.08)]",
							!ordering && "md:hidden",
						)}
					/>
				}
			>
				<GridIcon className="max-md:hidden" />
				<MoreIcon className="md:hidden" />
			</DropdownMenuTrigger>
			<DropdownMenuContent className="min-w-56 max-md:rounded-2xl max-md:p-1.5">
				<CollectionViewOptions ordering={ordering} />
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
