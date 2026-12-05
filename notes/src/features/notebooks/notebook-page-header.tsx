import { ChevronLeftIcon } from "@passui/icons/chevron-left";
import { EditIcon } from "@passui/icons/edit";
import { FolderIcon } from "@passui/icons/folder";
import { GlobeIcon } from "@passui/icons/globe";
import { HistoryIcon } from "@passui/icons/history";
import { SearchIcon } from "@passui/icons/search";
import { SidebarIcon } from "@passui/icons/sidebar";
import { Button, buttonVariants } from "@passui/react/button";
import { cn } from "@passui/react/cn";
import { Text } from "@passui/react/text";
import { Link } from "@tanstack/react-router";
import { IconButton } from "@/components/icon-button";
import { WindowControls } from "@/components/window-controls";

type Props = {
	/** What the page is: a note's name, or the name of a screen. */
	title: string | undefined;
	/** A quiet line under the title, such as how many notes a folder holds. Makes the bar taller. */
	subtitle?: string;
	/** The folder a note sits in, shown as a chip beside the title. */
	folderName?: string;
	/** The Library is hidden, so the window controls and the way back to it move here. */
	libraryHidden: boolean;
	/** Show the way back to the gallery on desktop too, not only on a phone. */
	backOnDesktop?: boolean;
	/** Makes a note here; shows the round New note button. */
	onCreate?: () => void;
	onBack: () => void;
	onShowLibrary: () => void;
};

/** The bar above the page: says what is open, or the app name when nothing is. */
export function NotebookPageHeader({
	title,
	subtitle,
	folderName,
	libraryHidden,
	backOnDesktop = false,
	onCreate,
	onBack,
	onShowLibrary,
}: Props) {
	return (
		<header
			data-tauri-drag-region
			className={cn(
				// Glass over the top of the page: what scrolls under it shows through, with a faint accent tint.
				"absolute inset-x-0 top-0 z-20 flex h-12 items-center gap-2 px-3 select-none",
				// Mostly clear: the page blurs behind it, with only a breath of the accent colour.
				"bg-[color-mix(in_srgb,var(--color-paper)_28%,transparent)] bg-linear-to-b from-accent/[0.07] to-transparent backdrop-blur-xl backdrop-saturate-150",
				"shadow-[inset_0_-0.5px_0_color-mix(in_srgb,var(--color-separator)_40%,transparent)]",
				subtitle && "md:px-5",
			)}
		>
			<IconButton
				label="Back to notes"
				onClick={onBack}
				className={cn("-ms-2", !backOnDesktop && "md:hidden")}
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
				<span className="grid min-w-0" data-tauri-drag-region>
					<Text
						as="h1"
						size={subtitle ? "headline" : "subheadline"}
						weight="semibold"
						truncate
						data-tauri-drag-region
					>
						{title ?? "Notables"}
					</Text>
					{subtitle && (
						<Text as="p" size="footnote" tone="secondary">
							{subtitle}
						</Text>
					)}
				</span>
			)}
			{folderName && (
				<span className="ms-auto flex items-center gap-1">
					<span className="me-1 flex h-7 shrink-0 items-center gap-1.5 rounded-full bg-fill px-2.5">
						<FolderIcon
							className="size-3.5 fill-accent text-accent"
							aria-hidden
						/>
						<Text as="span" size="footnote" tone="secondary">
							{folderName}
						</Text>
					</span>
					<IconButton
						label="Who can read it"
						className="size-8! rounded-full bg-fill!"
					>
						<GlobeIcon className="size-4.5" />
					</IconButton>
					<IconButton label="History" className="size-8! rounded-full bg-fill!">
						<HistoryIcon className="size-4.5" />
					</IconButton>
					<Button
						variant="secondary"
						size="sm"
						className="ms-2 h-7.5 rounded-full bg-accent-soft! px-3.5 text-accent-text!"
					>
						Share
					</Button>
				</span>
			)}
			{onCreate && (
				<span className="ms-auto flex items-center gap-1">
					<Link
						to="/search"
						aria-label="Search"
						className={cn(
							buttonVariants({ variant: "ghost", size: "icon-xs" }),
							"size-7! rounded-full",
						)}
					>
						<SearchIcon className="size-4" />
					</Link>
					<Button
						variant="secondary"
						size="icon-xs"
						aria-label="New note"
						className="size-7! rounded-full bg-accent-soft! text-accent-text!"
						onClick={onCreate}
					>
						<EditIcon className="size-3.5" />
					</Button>
				</span>
			)}
		</header>
	);
}
