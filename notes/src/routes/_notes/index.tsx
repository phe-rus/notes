import { CalendarCheckIcon } from "@passui/icons/calendar-check";
import { ClockIcon } from "@passui/icons/clock";
import { FolderIcon } from "@passui/icons/folder";
import { LayoutIcon } from "@passui/icons/layout";
import { LibraryIcon } from "@passui/icons/library";
import { NoteIcon } from "@passui/icons/note";
import { PlusSignIcon } from "@passui/icons/plus-sign";
import { SearchIcon } from "@passui/icons/search";
import { SettingsIcon } from "@passui/icons/settings";
import { TrashIcon } from "@passui/icons/trash";
import { Button } from "@passui/react/button";
import { Input } from "@passui/react/input";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetTitle,
} from "@passui/react/sheet";
import { Text } from "@passui/react/text";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useSelector } from "@tanstack/react-store";
import type { ComponentProps } from "react";
import { CollectionViewMenu } from "@/components/collections/collection-view-menu";
import { ItemCollection } from "@/components/collections/item-collection";
import { HomeLabel } from "@/components/home/home-label";
import { HomeRow } from "@/components/home/home-row";
import { HomeSection } from "@/components/home/home-section";
import { HomeTreeRow } from "@/components/home/home-tree-row";
import { ShortcutCarousel } from "@/components/home/shortcut-carousel";
import booksImage from "@/features/notebooks/carousel/books.jpg";
import calendarImage from "@/features/notebooks/carousel/calendar.jpg";
import notesImage from "@/features/notebooks/carousel/notes.jpg";
import templatesImage from "@/features/notebooks/carousel/templates.jpg";
import { CAROUSEL_ART } from "@/features/notebooks/carousel-art";
import {
	homeDraft,
	homeSearchSchema,
	resetHomeDraft,
	shouldOpenBooks,
	updateHomeDraft,
	useFolded,
} from "@/features/notebooks/home";
import {
	ALL_NOTES_ID,
	artifactsQueryOptions,
	useListedArtifacts,
} from "@/features/notebooks/notebook";
import { useTreeDrag } from "@/features/notebooks/notebook-drag";
import { useNotebook } from "@/features/notebooks/notebook-state";
import { NotebookTags } from "@/features/notebooks/notebook-tags";
import { useDueCount } from "@/features/notebooks/upcoming-page";
import { useWarmBodies } from "@/features/notebooks/warm-bodies";
import { useKidMode } from "@/features/settings/kid-mode";
import { formatAge } from "@/lib/format-age";

export const Route = createFileRoute("/_notes/")({
	validateSearch: homeSearchSchema,
	beforeLoad: ({ search }) => {
		if (shouldOpenBooks(search.view === "all"))
			throw redirect({ to: "/books" });
	},
	loader: ({ context }) =>
		context.queryClient.ensureQueryData(artifactsQueryOptions),
	staticData: { title: "Home", list: true },
	onLeave: resetHomeDraft,
	onStay: ({ search }) => {
		if (search.view === "all") resetHomeDraft();
	},
	component: RouteComponent,
});

function RouteComponent() {
	const search = Route.useSearch();
	const artifacts = useListedArtifacts();
	const notebook = useNotebook();

	const due = useDueCount();
	const [notebookOpen, setNotebookOpen] = useFolded("phone-notebook");
	const [recentsOpen, setRecentsOpen] = useFolded("phone-recents");
	// A folder is only made once it has a name, so no empty "Untitled" is left behind.
	const { naming, folderName } = useSelector(homeDraft);

	const kid = useKidMode();
	const dragFor = useTreeDrag(notebook, (id) =>
		window.dispatchEvent(
			new CustomEvent("notables:open-folder", { detail: id }),
		),
	);

	useWarmBodies(
		notebook.recent.slice(0, 6).map((r) => r.artifact),
		3,
	);
	const notes = artifacts.filter(
		(a) => a.kind === "file" && !a.isTemplate,
	).length;
	const roots = notebook
		.childrenOf(null)
		.filter((a) => !a.isTemplate && a.id !== "all");
	const folders = roots.filter((a) => a.kind !== "file");
	const pinned = artifacts.filter((a) => a.pinned);
	const icon = "size-5";
	const shortcuts: ComponentProps<typeof ShortcutCarousel>["items"] = [
		{
			to: "/search",
			name: "Search",
			icon: <SearchIcon className={icon} />,
			caption: "Find anything",
			art: CAROUSEL_ART.search,
			tone: "from-sky-400 to-indigo-500",
		},
		{
			to: "/upcoming",
			name: "Calendar",
			icon: <CalendarCheckIcon className={icon} />,
			caption: "Today and what is next",
			image: calendarImage,
			tone: "from-rose-400 to-orange-400",
			count: due > 0 ? due : undefined,
		},
		{
			to: "/",
			search: { view: "all" },
			name: "All notes",
			icon: <NoteIcon className={icon} />,
			caption: "Everything you wrote",
			image: notesImage,
			tone: "from-pink-400 to-fuchsia-500",
			count: notes,
		},
		...(kid
			? []
			: ([
					{
						to: "/books",
						name: "Books",
						icon: <LibraryIcon className={icon} />,
						caption: "Read and listen",
						image: booksImage,
						tone: "from-amber-400 to-orange-500",
					},
					{
						to: "/templates",
						name: "Templates",
						icon: <LayoutIcon className={icon} />,
						caption: "Start with a layout",
						image: templatesImage,
						tone: "from-emerald-400 to-teal-500",
					},
				] satisfies ComponentProps<typeof ShortcutCarousel>["items"])),
	];

	const cardClassName =
		"overflow-hidden rounded-2xl border border-separator/60 bg-paper";
	const roundButtonClassName =
		"grid size-8 shrink-0 place-items-center rounded-full bg-paper text-label shadow-[0_0_0_0.5px_rgba(40,30,0,0.14),0_2px_8px_rgba(40,30,0,0.08)]";
	const recent = notebook.recent.slice(0, 6);
	const onMakeFolder = () => {
		if (!folderName.trim()) return;
		void notebook.createFolder(null, folderName);
		updateHomeDraft({ folderName: "" });
		updateHomeDraft({ naming: false });
	};
	return (
		<section
			aria-label={search.view === "all" ? "All notes" : "Home"}
			className="flex h-full min-h-0 flex-col"
		>
			{search.view === "all" ? (
				<ItemCollection artifacts={artifacts} folderId={ALL_NOTES_ID} />
			) : (
				<>
					<div className="relative flex min-h-0 grow flex-col md:hidden">
						<Sheet
							open={naming}
							side="bottom"
							onOpenChange={({ open }) => updateHomeDraft({ naming: open })}
						>
							<SheetContent className="gap-3 px-4">
								<SheetTitle className="text-title2!">New folder</SheetTitle>
								<SheetDescription className="sr-only">
									Name the folder
								</SheetDescription>
								<Input
									autoFocus
									aria-label="Folder name"
									placeholder="Name"
									value={folderName}
									onChange={(e) =>
										updateHomeDraft({ folderName: e.target.value })
									}
									onKeyDown={(e) => e.key === "Enter" && onMakeFolder()}
								/>
								<Button disabled={!folderName.trim()} onClick={onMakeFolder}>
									Create
								</Button>
							</SheetContent>
						</Sheet>
						<header className="notebook-header absolute inset-x-0 top-0 z-20 flex items-center px-4">
							<div className="flex w-full items-center justify-between">
								<Text
									as="h1"
									weight="bold"
									className="px-1 text-[22px]! leading-7! font-semibold! tracking-tight"
								>
									Notables
								</Text>
								<span className="flex gap-1.5">
									<CollectionViewMenu />
									<Link
										to="/settings/$section"
										params={{ section: "general" }}
										aria-label="Settings"
										className={roundButtonClassName}
									>
										<SettingsIcon className="size-4" />
									</Link>
								</span>
							</div>
						</header>

						<div className="flex min-h-0 grow flex-col overflow-y-auto overscroll-contain px-4 pt-[calc(3rem+var(--notebook-safe-top))] pb-6 *:shrink-0">
							<ShortcutCarousel items={shortcuts} />
							{pinned.length > 0 && (
								<>
									<HomeLabel>Pinned</HomeLabel>
									<div className={cardClassName}>
										{pinned.map((item) => (
											<button
												key={item.id}
												type="button"
												className="block w-full text-start"
												data-note-target={item.id}
												onClick={() => notebook.select(item.id)}
											>
												<HomeRow
													icon={
														item.kind === "folder" ? (
															<FolderIcon className="size-4.5 fill-accent text-accent" />
														) : (
															<NoteIcon className="size-4.5" />
														)
													}
													name={item.name}
												/>
											</button>
										))}
									</div>
								</>
							)}
							<HomeSection
								title="Notebook"
								open={notebookOpen}
								onToggle={() => setNotebookOpen(!notebookOpen)}
								action={
									!kid && (
										<button
											type="button"
											aria-label="New folder"
											className="grid size-7 place-items-center rounded-full text-accent-text"
											onClick={() => updateHomeDraft({ naming: true })}
										>
											<PlusSignIcon className="size-4.5" />
										</button>
									)
								}
							>
								<div className="flex flex-col gap-px">
									{folders.map((folder) => (
										<HomeTreeRow
											key={folder.id}
											folder={folder}
											depth={0}
											notebook={notebook}
											dragFor={dragFor}
										/>
									))}
								</div>
							</HomeSection>

							<HomeSection
								title="Recents"
								open={recentsOpen}
								onToggle={() => setRecentsOpen(!recentsOpen)}
							>
								<div className="flex flex-col gap-px">
									{recent.length === 0 && (
										<div className="rounded-xl bg-fill/40">
											<HomeRow
												icon={<ClockIcon className="size-4" />}
												name="Nothing yet"
												plain
											/>
										</div>
									)}
									{recent.map(({ artifact: note, at }) => (
										<button
											key={note.id}
											type="button"
											className="block w-full rounded-xl bg-fill/40 text-start active:bg-fill"
											data-note-target={note.id}
											onClick={() => notebook.select(note.id)}
										>
											<HomeRow
												icon={<NoteIcon className="size-5" />}
												name={note.name}
												count={formatAge(at, Date.now())}
												plain
											/>
										</button>
									))}
								</div>
							</HomeSection>

							{!kid && (
								<div className="-ms-1 mt-2">
									<NotebookTags notebook={notebook} />
								</div>
							)}

							{!kid && (
								<div className="mt-2 rounded-xl bg-fill/60">
									<Link to="/trash" className="block rounded-xl active:bg-fill">
										<HomeRow
											icon={<TrashIcon className="size-5" />}
											name="Recently deleted"
											count="30d"
											plain
											danger
										/>
									</Link>
								</div>
							)}
						</div>
					</div>
					<div className="max-md:hidden">
						<ItemCollection artifacts={artifacts} folderId={ALL_NOTES_ID} />
					</div>
				</>
			)}
		</section>
	);
}
