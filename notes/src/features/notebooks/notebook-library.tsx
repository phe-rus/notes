import { ChevronLeftIcon } from "@passui/icons/chevron-left";
import { ChevronRightIcon } from "@passui/icons/chevron-right";
import { EditIcon } from "@passui/icons/edit";
import { FolderAddIcon } from "@passui/icons/folder-add";
import { SearchIcon } from "@passui/icons/search";
import { SettingsIcon } from "@passui/icons/settings";
import { SidebarIcon } from "@passui/icons/sidebar";
import { TrashIcon } from "@passui/icons/trash";
import { Avatar, AvatarFallback } from "@passui/react/avatar";
import { buttonVariants } from "@passui/react/button";
import { cn } from "@passui/react/cn";
import { Kbd, KbdGroup } from "@passui/react/kbd";
import {
	Sidebar,
	SidebarGroup,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
} from "@passui/react/sidebar";
import { Text } from "@passui/react/text";
import { Link, useCanGoBack, useRouter } from "@tanstack/react-router";
import { IconButton } from "@/components/icon-button";
import { WindowControls } from "@/components/window-controls";
import { NotebookRecent } from "@/features/notebooks/notebook-recent";
import type { Notebook } from "@/features/notebooks/notebook-state";
import type { TabId } from "@/features/notebooks/notebook-tabs";
import { NotebookTags } from "@/features/notebooks/notebook-tags";
import { NotebookTree } from "@/features/notebooks/notebook-tree";

type Props = {
	notebook: Notebook;
	/** The phone's current tab. Beside a page every section shows at once. */
	tab: TabId;
	onHide: () => void;
};

/**
 * The Library: the column beside the page with the actions, the notebook
 * tree, recents and settings. The design's left rail.
 */
export function NotebookLibrary({ notebook, tab, onHide }: Props) {
	const router = useRouter();
	const canGoBack = useCanGoBack();

	return (
		<div className="flex h-full w-full flex-col px-2 pb-2 md:w-64">
			<div
				data-tauri-drag-region
				className="flex h-12 shrink-0 items-center gap-1"
			>
				<WindowControls />
				<IconButton
					label="Hide library"
					onClick={onHide}
					className="max-md:hidden"
				>
					<SidebarIcon />
				</IconButton>
				<IconButton
					label="Back"
					disabled={!canGoBack}
					onClick={() => router.history.back()}
					className="max-md:hidden"
				>
					<ChevronLeftIcon />
				</IconButton>
				<IconButton
					label="Forward"
					onClick={() => router.history.forward()}
					className="max-md:hidden"
				>
					<ChevronRightIcon />
				</IconButton>
				<Text
					as="p"
					size="headline"
					weight="semibold"
					data-tauri-drag-region
					className="ps-2 md:hidden"
				>
					Notables
				</Text>
			</div>

			<Sidebar aria-label="Library" className="min-h-0 flex-1 gap-2">
				<div className="flex min-h-0 grow flex-col gap-4 overflow-y-auto">
					<SidebarGroup className={cn(tab !== "workspace" && "max-md:hidden")}>
						<SidebarMenu>
							<SidebarMenuItem>
								<SidebarMenuButton
									className="text-start"
									size="sm"
									icon={<EditIcon className="size-4" />}
									badge={<Shortcut keys={["Mod", "N"]} />}
									render={
										<button
											type="button"
											onClick={() => notebook.create(null)}
										/>
									}
								>
									New note
								</SidebarMenuButton>
							</SidebarMenuItem>
							<SidebarMenuItem>
								<SidebarMenuButton
									className="text-start"
									size="sm"
									icon={<FolderAddIcon className="size-4" />}
									render={
										<button
											type="button"
											onClick={() => notebook.createFolder(null)}
										/>
									}
								>
									New folder
								</SidebarMenuButton>
							</SidebarMenuItem>
							<SidebarMenuItem>
								<SidebarMenuButton
									size="sm"
									icon={<SearchIcon className="size-4" />}
									badge={<Shortcut keys={["Mod", "K"]} />}
									render={<Link to="/search" />}
								>
									Search
								</SidebarMenuButton>
							</SidebarMenuItem>
						</SidebarMenu>
					</SidebarGroup>

					<NotebookTree
						notebook={notebook}
						className={cn(
							"min-h-0 shrink",
							tab !== "workspace" && "max-md:hidden",
						)}
					/>
					{/* On a phone Recents is its own tab; beside a page it is pinned below. */}
					<NotebookRecent
						notebook={notebook}
						className={cn("md:hidden", tab !== "recent" && "max-md:hidden")}
					/>
					<NotebookTags
						notebook={notebook}
						className={cn(tab !== "workspace" && "max-md:hidden")}
					/>

					<SidebarGroup className={cn(tab !== "workspace" && "max-md:hidden")}>
						<SidebarMenu>
							<SidebarMenuItem>
								<SidebarMenuButton
									size="sm"
									className="text-danger! hover:text-danger!"
									icon={<TrashIcon className="size-4" />}
									badge={
										<Text
											as="span"
											size="caption2"
											tone="secondary"
											className="shrink-0 whitespace-nowrap"
										>
											30d
										</Text>
									}
									render={<Link to="/trash" />}
								>
									Recently deleted
								</SidebarMenuButton>
							</SidebarMenuItem>
						</SidebarMenu>
					</SidebarGroup>
				</div>

				{/* Recents stays in view however long or collapsed the tree is. */}
				<NotebookRecent
					notebook={notebook}
					className="max-h-40 shrink-0 overflow-y-auto border-separator/60 border-t pt-2 max-md:hidden"
				/>

				{/* Only Recents and the profile row are pinned: everything above scrolls. */}
				<footer
					className={cn(
						"flex h-8 shrink-0 items-center gap-2 px-2",
						tab !== "settings" && "max-md:hidden",
					)}
				>
					<Avatar className="bg-accent-soft! size-6!">
						<AvatarFallback className="text-accent-text! text-caption! font-semibold!">
							L
						</AvatarFallback>
					</Avatar>
					<Text
						as="span"
						size="subheadline"
						weight="medium"
						truncate
						className="grow"
					>
						Local
					</Text>
					<Link
						to="/settings/$section"
						params={{ section: "general" }}
						aria-label="Settings"
						className={buttonVariants({ variant: "ghost", size: "icon-xs" })}
					>
						<SettingsIcon className="size-4" />
					</Link>
				</footer>
			</Sidebar>
		</div>
	);
}

/** A keyboard shortcut shown at the end of an action, in the platform's own symbols. */
function Shortcut({ keys }: { keys: string[] }) {
	return (
		<KbdGroup className="gap-0.5">
			{keys.map((key, index) => (
				<Kbd
					key={key}
					// Bare keys, no cap: the modifier in the accent colour, the letter in warning.
					className={cn(
						"h-4! min-w-0! bg-transparent! px-0! shadow-none!",
						index === 0 ? "text-accent-text!" : "text-warning!",
					)}
				>
					{key}
				</Kbd>
			))}
		</KbdGroup>
	);
}
