import { ChevronLeftIcon } from "@passui/icons/chevron-left";
import { FolderIcon } from "@passui/icons/folder";
import { SidebarIcon } from "@passui/icons/sidebar";
import { Text } from "@passui/react/text";
import { IconButton } from "@/components/icon-button";
import { WindowControls } from "@/components/window-controls";

type Props = {
	/** What the page is: a note's name, or the name of a screen. */
	title: string | undefined;
	/** The folder a note sits in, shown as a chip beside the title. */
	folderName?: string;
	/** The Library is hidden, so the window controls and the way back to it move here. */
	libraryHidden: boolean;
	onBack: () => void;
	onShowLibrary: () => void;
};

/** The bar above the page: says what is open, or the app name when nothing is. */
export function NotebookPageHeader({
	title,
	folderName,
	libraryHidden,
	onBack,
	onShowLibrary,
}: Props) {
	return (
		<header
			data-tauri-drag-region
			className="flex h-12 shrink-0 items-center gap-2 px-3 select-none"
		>
			{/* Back to the list on a phone. */}
			<IconButton
				label="Back to notes"
				onClick={onBack}
				className="-ms-2 md:hidden"
			>
				<ChevronLeftIcon />
			</IconButton>
			<WindowControls className={libraryHidden ? undefined : "md:hidden"} />
			{libraryHidden && (
				<IconButton
					label="Show library"
					onClick={onShowLibrary}
					className="max-md:hidden"
				>
					<SidebarIcon />
				</IconButton>
			)}
			{title !== "" && (
				<Text
					as="h1"
					size="subheadline"
					weight="semibold"
					truncate
					data-tauri-drag-region
				>
					{title ?? "Notables"}
				</Text>
			)}
			{folderName && (
				<span className="flex h-7 shrink-0 items-center gap-1.5 rounded-full bg-fill px-2.5">
					<FolderIcon
						className="size-3.5 fill-accent text-accent"
						aria-hidden
					/>
					<Text as="span" size="footnote" tone="secondary">
						{folderName}
					</Text>
				</span>
			)}
		</header>
	);
}
