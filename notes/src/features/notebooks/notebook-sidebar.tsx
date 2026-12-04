import { ChevronLeftIcon } from "@passui/icons/chevron-left";
import { ChevronRightIcon } from "@passui/icons/chevron-right";
import { ClockIcon } from "@passui/icons/clock";
import { FileIcon } from "@passui/icons/file";
import { FolderIcon } from "@passui/icons/folder";
import { InfoIcon } from "@passui/icons/info";
import { MoreIcon } from "@passui/icons/more";
import { PlusIcon } from "@passui/icons/plus";
import { PublicIcon } from "@passui/icons/public";
import { RenameIcon } from "@passui/icons/rename";
import { SettingsIcon } from "@passui/icons/settings";
import { SidebarIcon } from "@passui/icons/sidebar";
import { TrashIcon } from "@passui/icons/trash";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@passui/react/alert-dialog";
import { cn } from "@passui/react/cn";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@passui/react/dropdown-menu";
import { TabBar, TabBarAction, TabBarItem } from "@passui/react/tab-bar";
import {
	type DragEvent,
	type PropsWithChildren,
	useEffect,
	useRef,
	useState,
} from "react";
import { Header } from "@/components/headers";
import { ALL_NOTES_ID, useNotebook } from "@/hooks/notebook";
import type { Artifact } from "@/types";
import { formatAge } from "@/utils/formating";

const INDENT = 14;
const ROW_PADDING = 8;

/** On a phone these are the bottom tabs; beside a page every section shows at once. */
const TABS = [
	{ id: "workspace", label: "Workspace", icon: FolderIcon },
	{ id: "recent", label: "Recent", icon: ClockIcon },
	{ id: "publications", label: "Publications", icon: PublicIcon },
	{ id: "settings", label: "Settings", icon: SettingsIcon },
] as const;

const press = cn(
	"duration-(--duration-instant) ease-standard motion-reduce:transition-none",
);
const small = cn(
	"grid size-6 shrink-0 place-items-center rounded-md outline-none max-md:size-9",
	"text-label-secondary hover:bg-accent/15 hover:text-accent-text",
	"focus-visible:ring-2 focus-visible:ring-accent/70 transition-colors",
	press,
);
const row = cn(
	"flex h-6.5 w-full items-center gap-2 rounded-lg text-start text-footnote max-md:h-11 max-md:text-body",
	"text-label-secondary outline-none transition-colors",
	"hover:bg-accent/8 hover:text-label active:bg-accent/15",
	"focus-visible:ring-2 focus-visible:ring-accent/70",
	press,
);
const current = cn(
	"bg-accent/15 font-medium text-accent-text hover:bg-accent/15",
);
const heading = cn("text-footnote font-semibold text-label ps-2");

/**
 * The notebook: a tree of notes beside the page. The same markup serves every
 * screen size. Past `md` the tree and the page sit side by side; below it the
 * tree fills the screen until a note is opened, which then takes its place,
 * and the sections become tabs along the bottom.
 */
export function SidebarProvider({ children }: PropsWithChildren) {
	const notebook = useNotebook();
	const { byId, childrenOf, countOf, deleting, selectedId } = notebook;

	const [collapsed, setCollapsed] = useState(false);
	const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
	const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("workspace");
	// Who is being dragged. Highlights are set on the rows directly, not in state.
	const dragging = useRef<string | null>(null);

	// Cmd/Ctrl+B, the shortcut every notes app has taught people.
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

	const toggle = (id: string, to = !open.has(id)) =>
		setOpen((ids) => {
			const next = new Set(ids);
			if (to) next.add(id);
			else next.delete(id);
			return next;
		});

	// Every row that is showing, in order, with how deep it sits.
	const rows: { artifact: Artifact; depth: number }[] = [];
	const walk = (parentId: string | null, depth: number) => {
		for (const artifact of childrenOf(parentId)) {
			rows.push({ artifact, depth });
			if (open.has(artifact.id)) walk(artifact.id, depth + 1);
		}
	};
	walk(null, 0);

	/** True when `id` is `ancestorId` or sits anywhere beneath it. */
	const isWithin = (ancestorId: string, id: string) => {
		for (let at = byId.get(id); at; at = byId.get(at.parentId ?? "")) {
			if (at.id === ancestorId) return true;
		}
		return false;
	};

	const zoneAt = (event: DragEvent<HTMLElement>) => {
		const box = event.currentTarget.getBoundingClientRect();
		const ratio = (event.clientY - box.top) / box.height;
		return ratio < 0.25 ? "before" : ratio > 0.75 ? "after" : "inside";
	};

	const drop = (event: DragEvent<HTMLElement>, target: Artifact) => {
		event.preventDefault();
		const zone = zoneAt(event);
		delete event.currentTarget.dataset.zone;
		const id = dragging.current;
		dragging.current = null;
		if (!id || id === target.id || isWithin(id, target.id)) return;

		if (zone === "inside") {
			toggle(target.id, true);
			void notebook.move(id, target.id, null);
			return;
		}
		if (zone === "before") {
			void notebook.move(id, target.parentId, target.id);
			return;
		}
		const siblings = childrenOf(target.parentId);
		const next = siblings[siblings.indexOf(target) + 1]?.id ?? null;
		if (next !== id) void notebook.move(id, target.parentId, next);
	};

	const selected = byId.get(selectedId ?? "");

	return (
		<div className={cn("relative flex h-dvh bg-background md:h-screen")}>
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
						<p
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
						<section
							className={cn(
								"grid gap-2",
								tab !== "workspace" && "max-md:hidden",
							)}
						>
							<header className={cn("flex items-center justify-between")}>
								<h2 className={heading}>Workspace</h2>
								<button
									type="button"
									aria-label="Add note"
									onClick={() => notebook.create(null)}
									className={cn(small, "max-md:hidden")}
								>
									<PlusIcon aria-hidden className={cn("size-3.5")} />
								</button>
							</header>

							<ul className={cn("flex min-w-0 flex-col gap-0.5")}>
								{rows.map(({ artifact, depth }) => {
									const { id, name } = artifact;
									const isBranch = countOf(artifact) > 0 && id !== ALL_NOTES_ID;
									const Icon = isBranch ? FolderIcon : FileIcon;
									const fixed = id === ALL_NOTES_ID;
									const style = {
										paddingInlineStart: ROW_PADDING + depth * INDENT,
									};

									return (
										<li
											key={id}
											className={cn(
												"transition-[opacity,translate] starting:-translate-y-1 starting:opacity-0",
												press,
											)}
										>
											{/* biome-ignore lint/a11y/noStaticElementInteractions: drop target; the button inside is the keyboard control */}
											<div
												onDragOver={(event) => {
													const from = dragging.current;
													if (
														fixed ||
														!from ||
														from === id ||
														isWithin(from, id)
													)
														return;
													event.preventDefault();
													event.dataTransfer.dropEffect = "move";
													event.currentTarget.dataset.zone = zoneAt(event);
												}}
												onDragLeave={(event) => {
													if (
														!event.currentTarget.contains(
															event.relatedTarget as Node,
														)
													)
														delete event.currentTarget.dataset.zone;
												}}
												onDrop={(event) => drop(event, artifact)}
												className={cn(
													"group/row relative rounded-lg",
													"data-[zone=inside]:ring-2 data-[zone=inside]:ring-accent/60",
													"data-[zone=before]:shadow-[0_-2px_0_0_var(--color-accent)]",
													"data-[zone=after]:shadow-[0_2px_0_0_var(--color-accent)]",
												)}
											>
												{notebook.editingId === id ? (
													<div
														className={cn(row, "bg-accent/8 pe-2")}
														style={style}
													>
														<Icon
															aria-hidden
															className={cn("size-4 shrink-0 max-md:size-6")}
														/>
														<input
															{...notebook.nameInput(artifact)}
															className={cn(
																"min-w-0 grow bg-transparent text-label outline-none selection:bg-accent/30",
															)}
														/>
													</div>
												) : (
													<button
														type="button"
														draggable={!fixed}
														aria-expanded={isBranch ? open.has(id) : undefined}
														aria-current={selectedId === id || undefined}
														// A folder opens in place; only a note takes you to the page.
														onClick={() =>
															isBranch ? toggle(id) : notebook.select(id)
														}
														onDoubleClick={() =>
															!fixed && notebook.startEditing(id)
														}
														onKeyDown={(event) => {
															if (fixed) return;
															if (event.key === "F2") notebook.startEditing(id);
															if (event.key === "Delete")
																notebook.askDelete(artifact);
														}}
														onDragStart={(event) => {
															event.dataTransfer.effectAllowed = "move";
															event.dataTransfer.setData("text/plain", id);
															dragging.current = id;
														}}
														onDragEnd={() => {
															dragging.current = null;
														}}
														style={style}
														className={cn(
															row,
															fixed ? "pe-8" : "pe-20 md:pe-14",
															selectedId === id && current,
														)}
													>
														{/* A folder shows its chevron in place of its icon on hover. */}
														<span
															className={cn(
																"relative grid size-4 shrink-0 place-items-center max-md:size-6",
															)}
														>
															<Icon
																aria-hidden
																className={cn(
																	"size-4 transition-[opacity,scale] max-md:size-6",
																	press,
																	isBranch &&
																		"group-hover/row:scale-75 group-hover/row:opacity-0",
																)}
															/>
															{isBranch && (
																<ChevronRightIcon
																	aria-hidden
																	className={cn(
																		"absolute size-4 scale-75 opacity-0 transition-[opacity,scale,rotate] max-md:size-5",
																		press,
																		"group-hover/row:scale-100 group-hover/row:opacity-100",
																		open.has(id) && "rotate-90",
																	)}
																/>
															)}
														</span>
														<span className={cn("truncate")}>{name}</span>
													</button>
												)}

												{notebook.editingId !== id && (
													<div
														className={cn(
															"absolute inset-y-0 inset-e-1 flex items-center gap-0.5",
															"translate-x-1 opacity-0 transition-[opacity,translate]",
															press,
															// No hover on a touch screen, so the actions stay in view.
															"max-md:translate-x-0 max-md:opacity-100",
															"group-hover/row:translate-x-0 group-hover/row:opacity-100",
															"group-has-focus-visible/row:translate-x-0 group-has-focus-visible/row:opacity-100",
															"has-data-[state=open]:translate-x-0 has-data-[state=open]:opacity-100",
														)}
													>
														{!fixed && (
															<DropdownMenu placement="bottom-end">
																<DropdownMenuTrigger
																	aria-label={`Options for ${name}`}
																	className={small}
																>
																	<MoreIcon
																		aria-hidden
																		className={cn("size-3.5 max-md:size-5")}
																	/>
																</DropdownMenuTrigger>
																<DropdownMenuContent>
																	<DropdownMenuItem
																		value="rename"
																		onSelect={() => notebook.startEditing(id)}
																	>
																		<RenameIcon
																			aria-hidden
																			className={cn("size-4")}
																		/>
																		Rename
																	</DropdownMenuItem>
																	<DropdownMenuItem
																		value="delete"
																		onSelect={() =>
																			notebook.askDelete(artifact)
																		}
																	>
																		<TrashIcon
																			aria-hidden
																			className={cn("size-4")}
																		/>
																		Delete
																	</DropdownMenuItem>
																</DropdownMenuContent>
															</DropdownMenu>
														)}
														<button
															type="button"
															aria-label={`Add inside ${name}`}
															onClick={() => {
																toggle(id, true);
																void notebook.create(fixed ? null : id);
															}}
															className={small}
														>
															<PlusIcon
																aria-hidden
																className={cn("size-3.5 max-md:size-5")}
															/>
														</button>
													</div>
												)}
											</div>
										</li>
									);
								})}
							</ul>
						</section>

						<section
							className={cn(
								"grid gap-2",
								tab !== "recent" && "max-md:hidden",
								notebook.recent.length === 0 && "md:hidden",
							)}
						>
							<h2 className={heading}>Recent</h2>
							<ul className={cn("flex min-w-0 flex-col gap-0.5")}>
								{notebook.recent.map(({ artifact, at }) => (
									<li key={artifact.id}>
										<button
											type="button"
											aria-current={selectedId === artifact.id || undefined}
											onClick={() => notebook.select(artifact.id)}
											className={cn(
												row,
												"px-2",
												selectedId === artifact.id && current,
											)}
										>
											<ClockIcon
												aria-hidden
												className={cn("size-4 shrink-0 max-md:size-6")}
											/>
											<span className={cn("grow truncate")}>
												{artifact.name}
											</span>
											<span
												className={cn(
													"shrink-0 text-caption2 text-label-tertiary tabular-nums",
												)}
											>
												{formatAge(at, Date.now())}
											</span>
										</button>
									</li>
								))}
							</ul>
							{notebook.recent.length === 0 && (
								<p className={cn("px-2 text-subheadline text-label-secondary")}>
									Things you open show up here.
								</p>
							)}
						</section>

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
					{/* Back to the list on a phone; the way back to the sidebar when it is hidden. */}
					<button
						type="button"
						aria-label="Back to notes"
						onClick={() => notebook.select(null)}
						className={cn(small, "-ms-2 text-accent-text md:hidden")}
					>
						<ChevronLeftIcon aria-hidden className={cn("size-5")} />
					</button>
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
						className={cn(
							"truncate font-display text-headline font-semibold text-label",
						)}
					>
						{selected?.name ?? "Notables"}
					</h1>
				</Header>
				<div className={cn("min-h-0 grow overflow-y-auto")}>{children}</div>
			</main>

			{/* Phone only: the sections as tabs, with the add button beside them. */}
			{!selected && (
				<div
					className={cn(
						"pointer-events-none fixed inset-x-0 bottom-0 z-200 flex px-3 md:hidden",
						"pb-[max(0.75rem,env(safe-area-inset-bottom))] *:pointer-events-auto",
						"**:data-[slot=tab-bar-root]:w-full **:data-[slot=tab-bar]:grow",
						"**:data-[slot=tab-bar-item]:min-w-0 **:data-[slot=tab-bar-item]:flex-1 **:data-[slot=tab-bar-item]:whitespace-nowrap",
					)}
				>
					<TabBar
						size="sm"
						action={
							<TabBarAction
								icon={<PlusIcon aria-hidden />}
								label="New note"
								onClick={() => notebook.create(null)}
							/>
						}
					>
						{TABS.map(({ id, label, icon: Icon }) => (
							<TabBarItem
								key={id}
								icon={<Icon aria-hidden />}
								label={label}
								active={tab === id}
								onClick={() => setTab(id)}
							/>
						))}
					</TabBar>
				</div>
			)}

			<AlertDialog
				open={deleting !== null}
				onOpenChange={({ open }) => open || notebook.cancelDelete()}
			>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>Delete “{deleting?.name}”?</AlertDialogTitle>
						<AlertDialogDescription>
							{deleting && countOf(deleting) > 0
								? "This also deletes everything inside it. It can't be undone."
								: "It can't be undone."}
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>Cancel</AlertDialogCancel>
						<AlertDialogAction onClick={notebook.confirmDelete}>
							Delete
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</div>
	);
}
