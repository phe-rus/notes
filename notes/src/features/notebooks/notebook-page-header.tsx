import { ChevronLeftIcon } from "@passui/icons/chevron-left";
import { SidebarIcon } from "@passui/icons/sidebar";
import { cn } from "@passui/react/cn";
import { Header } from "@/components/header";
import { IconButton } from "@/components/icon-button";
import { WindowControls } from "@/components/window-controls";

type Props = {
	/** The open note's name, or nothing when no note is open. */
	title: string | undefined;
	/** The sidebar is hidden, so its controls and the way to bring it back move here. */
	sidebarHidden: boolean;
	onBack: () => void;
	onShowSidebar: () => void;
};

/** The bar above the page: says what is open, or the app name when nothing is. */
export function NotebookPageHeader({
	title,
	sidebarHidden,
	onBack,
	onShowSidebar,
}: Props) {
	return (
		<Header>
			{/* Back to the list on a phone. */}
			<IconButton
				label="Back to notes"
				onClick={onBack}
				className="-ms-2 text-accent-text md:hidden"
			>
				<ChevronLeftIcon aria-hidden className={cn("size-5")} />
			</IconButton>
			{sidebarHidden && <WindowControls />}
			{sidebarHidden && (
				<IconButton
					label="Show sidebar"
					onClick={onShowSidebar}
					className="me-1 max-md:hidden"
				>
					<SidebarIcon aria-hidden className={cn("size-4")} />
				</IconButton>
			)}
			<h1
				data-tauri-drag-region
				className={cn(
					"truncate font-display text-headline font-semibold text-label",
				)}
			>
				{title ?? "Notables"}
			</h1>
		</Header>
	);
}
