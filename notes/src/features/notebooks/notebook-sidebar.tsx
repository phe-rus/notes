import { ChevronLeftIcon } from "@passui/icons/chevron-left";
import { InfoIcon } from "@passui/icons/info";
import { SettingsIcon } from "@passui/icons/settings";
import { SidebarIcon } from "@passui/icons/sidebar";
import { cn } from "@passui/react/cn";
import { type PropsWithChildren, useEffect, useState } from "react";
import { Header } from "@/components/header";
import { WindowControls } from "@/components/window-controls";
import { NotebookDeleteDialog } from "@/features/notebooks/notebook-delete-dialog";
import { NotebookRecent } from "@/features/notebooks/notebook-recent";
import { useNotebook } from "@/features/notebooks/notebook-state";
import { row, small } from "@/features/notebooks/notebook-styles";
import { NotebookTabs, type TabId } from "@/features/notebooks/notebook-tabs";
import { NotebookTree } from "@/features/notebooks/notebook-tree";

/**
 * The notebook: a tree of notes beside the page. The same markup serves every
 * screen size. Past `md` the tree and the page sit side by side; below it the
 * tree fills the screen until a note is opened, which then takes its place,
 * and the sections become tabs along the bottom.
 */
export function NotebookSidebar({ children }: PropsWithChildren) {
	const notebook = useNotebook();
	const { byId, selectedId } = notebook;
	const [collapsed, setCollapsed] = useState(false);
	const [tab, setTab] = useState<TabId>("workspace");

	// Cmd/Ctrl+B, the shortcut every notes app has taught people. It listens on
	// the window, which only an effect can reach.
	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "b") {
				event.preventDefault();
				setCollapsed((value) => !value);
			}
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, []);

	const selected = byId.get(selectedId ?? "");

	return (
		<div
			className={cn(
				"relative flex h-dvh overflow-hidden bg-background md:h-screen md:rounded-3xl md:[corner-shape:squircle] md:ring-[0.5px] md:ring-separator",
			)}
		>
			<aside
				aria-label="Notebook"
				inert={collapsed}
				className={cn(
					"shrink-0 overflow-hidden select-none md:transition-[width] md:pt-1.5",
					"duration-(--duration-fast) ease-standard motion-reduce:transition-none",
					"max-md:w-full",
					collapsed ? "md:w-0" : "md:w-64",
					// On a phone the open note takes the whole screen.
					selected && "max-md:hidden",
				)}
			>
				{/* Fixed width inside, so closing slides away instead of squashing. */}
				<section className={cn("flex h-full w-full flex-col md:w-64")}>
					<Header
						actions={
							<button
								type="button"
								aria-label="Hide sidebar"
								onClick={() => setCollapsed(true)}
								className={cn(small, "max-md:hidden")}
							>
								<SidebarIcon aria-hidden className={cn("size-4")} />
							</button>
						}
					>
						<WindowControls />
						<p
							data-tauri-drag-region
							className={cn(
								"font-display text-headline font-semibold text-label",
							)}
						>
							Notables
						</p>
					</Header>

					<div
						className={cn(
							"flex min-h-0 grow flex-col gap-4 overflow-y-auto px-1 py-1 max-md:pb-28",
						)}
					>
						<NotebookTree notebook={notebook} active={tab === "workspace"} />
						<NotebookRecent notebook={notebook} active={tab === "recent"} />

						{/* Phone only: there is nothing to publish yet. */}
						{tab === "publications" && (
							<p
								className={cn(
									"px-2 text-subheadline text-label-secondary md:hidden",
								)}
							>
								Notes you publish show up here.
							</p>
						)}
					</div>

					<footer
						className={cn(
							"grid gap-0.5 px-1 pt-2 pb-1.5",
							tab !== "settings" && "max-md:hidden",
						)}
					>
						<button type="button" className={cn(row, "px-2")}>
							<SettingsIcon
								aria-hidden
								className={cn("size-4 max-md:size-6")}
							/>
							Settings
						</button>
						<button type="button" className={cn(row, "px-2")}>
							<InfoIcon aria-hidden className={cn("size-4 max-md:size-6")} />
							About
						</button>
					</footer>
				</section>
			</aside>

			<main
				className={cn(
					"flex min-w-0 flex-1 flex-col bg-elevated md:m-1.5 md:rounded-md md:shadow-sm",
					!selected && "max-md:hidden",
				)}
			>
				{/* Says what is open, or the app name when nothing is. */}
				<Header>
					{/* Back to the list on a phone. */}
					<button
						type="button"
						aria-label="Back to notes"
						onClick={() => notebook.select(null)}
						className={cn(small, "-ms-2 text-accent-text md:hidden")}
					>
						<ChevronLeftIcon aria-hidden className={cn("size-5")} />
					</button>
					{collapsed && <WindowControls />}
					{collapsed && (
						<button
							type="button"
							aria-label="Show sidebar"
							onClick={() => setCollapsed(false)}
							className={cn(small, "me-1 max-md:hidden")}
						>
							<SidebarIcon aria-hidden className={cn("size-4")} />
						</button>
					)}
					<h1
						data-tauri-drag-region
						className={cn(
							"truncate font-display text-headline font-semibold text-label",
						)}
					>
						{selected?.name ?? "Notables"}
					</h1>
				</Header>
				<div className={cn("min-h-0 grow overflow-y-auto")}>{children}</div>
			</main>

			{!selected && (
				<NotebookTabs
					tab={tab}
					onTab={setTab}
					onCreate={() => notebook.create(null)}
				/>
			)}

			<NotebookDeleteDialog notebook={notebook} />
		</div>
	);
}
