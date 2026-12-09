import { IconButton } from "@notables/kernel/components/icon-button";
import { ChevronLeftIcon } from "@passui/icons/chevron-left";
import { EditIcon } from "@passui/icons/edit";
import { GlobeIcon } from "@passui/icons/globe";
import { SearchIcon } from "@passui/icons/search";
import { SidebarIcon } from "@passui/icons/sidebar";
import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
} from "@passui/react/breadcrumb";
import { Button, buttonVariants } from "@passui/react/button";
import { cn } from "@passui/react/cn";
import { Text } from "@passui/react/text";
import { Link } from "@tanstack/react-router";
import { Fragment, type ReactNode } from "react";
import { WindowControls } from "@/components/window-controls";

type Props = {
	/** What the page is: a note's name, or the name of a screen. */
	title: string | undefined;
	/** The folder a note sits in, shown as a chip beside the title. */
	folderName?: string;
	/** The folders above a note, outermost first, each a step back up to its list. */
	trail?: { id: string; name: string }[];
	onOpenFolder?: (id: string) => void;
	/** Show the way back to the gallery on desktop too, not only on a phone. */
	backOnDesktop?: boolean;
	/** Makes a note here; shows the round New note button. */
	onCreate?: () => void;
	onBack: () => void;
	onShowLibrary: () => void;
	history?: ReactNode;
	actions?: ReactNode;
	/** Makes the title a button, like the calendar's, where it steps out a level. */
	onTitle?: () => void;
};

/** The bar above the page: says what is open, or the app name when nothing is. */
export function NotebookPageHeader({
	title,
	folderName,
	trail = [],
	onOpenFolder,
	backOnDesktop = false,
	onCreate,
	onBack,
	onShowLibrary,
	history,
	actions,
	onTitle,
}: Props) {
	return (
		<header
			data-tauri-drag-region
			className={cn(
				// Glass over the top of the page: what scrolls under it shows through, with a faint accent tint.
				"absolute inset-x-0 top-0 z-20 flex h-12 items-center gap-2 px-5 select-none",
				// Nothing painted: the page shows through, blurred.
				"backdrop-blur-xl",
			)}
		>
			{!folderName && trail.length === 0 && (
				<IconButton
					label="Back to notes"
					onClick={onBack}
					className={cn(!backOnDesktop && "md:hidden")}
				>
					<ChevronLeftIcon />
				</IconButton>
			)}
			<WindowControls className="md:hidden md:in-data-library-hidden:flex!" />
			<span className="hidden md:in-data-library-hidden:contents">
				<IconButton
					label="Show library"
					onClick={onShowLibrary}
					className="max-md:hidden"
				>
					<SidebarIcon />
				</IconButton>
			</span>
			{trail.length > 0 && (
				<Breadcrumb className="min-w-0" data-tauri-drag-region>
					<BreadcrumbList className="flex-nowrap gap-1.5 px-0 text-subheadline">
						{trail.map((crumb) => (
							<Fragment key={crumb.id}>
								<BreadcrumbItem className="px-0">
									<BreadcrumbLink
										render={
											<button
												type="button"
												onClick={() =>
													crumb.id && onOpenFolder
														? onOpenFolder(crumb.id)
														: onBack()
												}
											/>
										}
										className="px-0"
									>
										{crumb.name}
									</BreadcrumbLink>
								</BreadcrumbItem>
								<BreadcrumbSeparator />
							</Fragment>
						))}
						<BreadcrumbItem className="min-w-0 px-0">
							<BreadcrumbPage className="truncate font-semibold">
								{title ?? "Notables"}
							</BreadcrumbPage>
						</BreadcrumbItem>
					</BreadcrumbList>
				</Breadcrumb>
			)}
			{title !== "" && trail.length === 0 && (
				<span className="grid min-w-0" data-tauri-drag-region>
					<Text
						as="h1"
						size="subheadline"
						weight="semibold"
						truncate
						data-tauri-drag-region
					>
						{onTitle ? (
							<button
								type="button"
								onClick={onTitle}
								className="truncate rounded-lg px-1.5 py-0.5 -mx-1.5 text-start transition-colors hover:bg-fill/60"
							>
								{title}
							</button>
						) : (
							(title ?? "Notables")
						)}
					</Text>
				</span>
			)}
			{folderName && (
				<span className="ms-auto flex items-center gap-1">
					<IconButton
						label="Who can read it"
						className="size-7! rounded-full bg-fill!"
					>
						<GlobeIcon />
					</IconButton>
					{history}
					<Button
						variant="secondary"
						size="xs"
						className="rounded-full bg-accent-soft! px-3.5 text-accent-text!"
					>
						Share
					</Button>
				</span>
			)}
			{history && !folderName && <span className="ms-auto">{history}</span>}
			{!onCreate && actions && (
				<span className="ms-auto flex items-center gap-1">{actions}</span>
			)}
			{onCreate && (
				<span className="ms-auto flex items-center gap-1">
					{actions}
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
