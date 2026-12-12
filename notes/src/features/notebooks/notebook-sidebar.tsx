import { cn } from "@passui/react/cn";
import { useMediaQuery } from "@passui/react/use-media-query";
import { useQueryClient } from "@tanstack/react-query";
import {
	useMatches,
	useNavigate,
	useRouterState,
} from "@tanstack/react-router";
import { useSelector } from "@tanstack/react-store";
import { type PropsWithChildren, useCallback, useEffect, useRef } from "react";
import { WindowFrame } from "@/components/window-frame";
import { BookActions } from "@/features/books/book-actions";
import { CalendarHeaderTools } from "@/features/notebooks/calendar-header-tools";
import {
	calendarControls,
	calendarTitle,
	useCalendar,
} from "@/features/notebooks/calendar-state";
import { ClientChooser } from "@/features/notebooks/client-chooser";
import { DatabaseHeaderTools } from "@/features/notebooks/database-header-tools";
import { upcomingOf } from "@/features/notebooks/dates";
import { externalEdits } from "@/features/notebooks/external";
import { GraphHeaderTools } from "@/features/notebooks/graph-header-tools";
import {
	BookPageButton,
	MindMapButton,
} from "@/features/notebooks/mind-map-button";
import { NoteHeaderTools } from "@/features/notebooks/note-header-tools";
import { printNote } from "@/features/notebooks/note-pdf";
import {
	ALL_NOTES_ID,
	refreshAfterExternalEdit,
	trailOf,
} from "@/features/notebooks/notebook";
import { NotebookLibrary } from "@/features/notebooks/notebook-library";
import { NotebookPageHeader } from "@/features/notebooks/notebook-page-header";
import { useNotebook } from "@/features/notebooks/notebook-state";
import { useReminders } from "@/features/notebooks/reminders";
import { SearchHeaderField } from "@/features/notebooks/search-page";
import { sideAtom } from "@/features/notebooks/side";
import { TrashHeaderTools } from "@/features/notebooks/trash-header-tools";
import { preferences } from "@/features/settings/preferences";
import { usePageMotion } from "@/lib/page-transition";
import { invokeCommand } from "@/lib/platform";
import { toast } from "@/lib/toast";
import { GalleryArrangement } from "./gallery-arrangement";
import { readPaper } from "./paper-model";
import { PaperPane, paperOpen } from "./paper-pane";

/** The launch reminder shows once, however often the window remounts. */
let announced = false;

/** The Library step in a book page's trail; it is not a folder. */
const LIBRARY_CRUMB = "books:library";
const AUTHOR_CRUMB = "books:author:";

/** On the Books side, Mod+1 to Mod+3 open Home, Library and Store. */
const BOOKS_KEYS: Record<string, string> = {
	"1": "/books",
	"2": "/books/library",
	"3": "/books/store",
};

/**
 * The notebook window: the Library on the sidebar surface and the page on a
 * sheet of paper beside it. Past `md` they sit side by side; below it the
 * Library fills the screen until something is opened, and the sections become
 * tabs along the bottom.
 */
export function NotebookSidebar({ children }: PropsWithChildren) {
	const notebook = useNotebook();
	const navigate = useNavigate();
	const { byId, selectedId, folderId, atFront } = notebook;
	const settingsOpen = useRouterState({
		select: (state) =>
			state.location.pathname.startsWith("/settings/") &&
			(state.location.search as { open?: boolean }).open === true,
	});
	const phone = useMediaQuery("(max-width: 767px)");
	const leafMatch = useMatches().at(-1);
	const leaf = leafMatch?.staticData;
	const tagParam = (leafMatch?.params as { tag?: string } | undefined)?.tag;
	const {
		visible: calendarMonth,
		view: calendarView,
		selected: calendarDay,
	} = useCalendar();
	const pageTitle =
		leaf?.title === "Calendar" && calendarMonth !== null
			? calendarTitle(calendarView, calendarMonth, calendarDay)
			: (leaf?.title ?? (tagParam ? `#${tagParam}` : undefined));
	const showList = leaf?.list === true;
	// This is window presentation, not notebook state: leave the editor and tree mounted.
	const setLibraryHidden = useCallback((hidden: boolean) => {
		document.documentElement.toggleAttribute("data-library-hidden", hidden);
		document
			.querySelector('aside[aria-label="Notebook"]')
			?.toggleAttribute("inert", hidden);
	}, []);
	const hideLibrary = useCallback(
		() => setLibraryHidden(true),
		[setLibraryHidden],
	);
	useEffect(
		() => () => document.documentElement.removeAttribute("data-library-hidden"),
		[],
	);

	// Edits made to the readable files outside the app are read when the window is shown again.
	const queryClient = useQueryClient();
	useEffect(() => {
		const pull = async () => {
			const changed = await invokeCommand<number>("sync_from_files", {
				fallback: 0,
			}).catch(() => 0);
			if (changed > 0) {
				await refreshAfterExternalEdit(queryClient);
				externalEdits.set((count) => count + 1);
			}
		};
		window.addEventListener("focus", pull);
		return () => window.removeEventListener("focus", pull);
	}, [queryClient]);

	// Mod+B hides the Library, Mod+N makes a note, Mod+K opens search: the
	// shortcuts the design shows. They listen on the window, which only an
	// effect can reach.
	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if (!(event.metaKey || event.ctrlKey)) return;
			const key = event.key.toLowerCase();
			if (key === "b")
				setLibraryHidden(
					!document.documentElement.hasAttribute("data-library-hidden"),
				);
			else if (key === "n") void notebook.create(null);
			else if (key === "k") void navigate({ to: "/search" });
			else if (key === "p" && document.querySelector("[data-lexical-editor]"))
				void printNote();
			else if (sideAtom.get() === "books" && BOOKS_KEYS[key])
				void navigate({ to: BOOKS_KEYS[key] });
			else return;
			event.preventDefault();
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [notebook.create, navigate, setLibraryHidden]);

	// Once per launch, say what is late or due today and where to see it.
	const { artifacts } = notebook;
	useEffect(() => {
		if (announced || artifacts.length === 0) return;
		announced = true;
		const { overdue, today } = upcomingOf(artifacts, Date.now());
		const count = overdue.length + today.length;
		if (count === 0) return;
		toast.info(
			`${count} ${count === 1 ? "thing is" : "things are"} due today or late`,
			{
				action: {
					label: "View",
					onClick: () => void navigate({ to: "/upcoming" }),
				},
			},
		);
	}, [artifacts, navigate]);

	useReminders(artifacts, useSelector(preferences).reminders);

	const page = useRef<HTMLElement>(null);
	const library = useRef<HTMLElement>(null);
	usePageMotion(page, library);

	// A book's page names the book and goes back to the Library, like a note goes back to its folder.
	const bookId = (
		leafMatch?.routeId === "/_notes/books/book/$id"
			? (leafMatch.params as { id: string }).id
			: undefined
	) as string | undefined;
	const bookItem = bookId ? byId.get(bookId) : undefined;
	const bookTitle = bookItem?.book?.title || bookItem?.name;
	// An author you came through to reach this book sits between the Library and it.
	const fromAuthor = bookItem
		? (leafMatch?.search as { from?: string } | undefined)?.from
		: undefined;
	const authorName =
		leafMatch?.routeId === "/_notes/books/author/$name"
			? decodeURIComponent((leafMatch.params as { name: string }).name)
			: undefined;

	const note = byId.get(selectedId ?? "");
	const paperShown = useSelector(paperOpen);
	const paperDoc = note ? readPaper(note) : null;
	const folder = byId.get(note?.parentId ?? folderId ?? "");
	const listFolderId = folderId ?? ALL_NOTES_ID;
	// A list page is named by its folder, or by its own title (Tags), or is "All notes".
	const title = showList
		? ((folderId ? byId.get(folderId)?.name : pageTitle) ??
			byId.get(listFolderId)?.name ??
			"Notes")
		: (bookTitle ?? authorName ?? note?.name ?? folder?.name ?? pageTitle);

	return (
		<WindowFrame>
			<ClientChooser />
			<aside
				ref={library}
				aria-label="Notebook"
				className={cn(
					"shrink-0 overflow-hidden select-none md:transition-[width] md:duration-(--spring-smooth-duration) md:ease-(--spring-smooth) motion-reduce:transition-none",
					"max-md:flex max-md:min-h-0 max-md:w-full max-md:flex-col",
					"md:w-64 md:in-data-library-hidden:w-0",
					// On a phone the page takes the whole screen once you leave the front.
					!atFront && "max-md:hidden",
				)}
			>
				<NotebookLibrary notebook={notebook} onHide={hideLibrary} />
			</aside>

			<main
				ref={page}
				className={cn(
					"squircle shadow-[inset_0_0_0_0.5px_color-mix(in_srgb,var(--color-glass-rim)_55%,transparent),inset_0_0.5px_0_var(--color-glass-specular)] [--squircle-radius:0.625rem] m-1.5 ms-0 flex min-w-0 flex-1 overflow-hidden bg-(--window) max-md:m-0 max-md:[--squircle-radius:0px]",
					note ? "md:bg-paper" : "md:bg-background md:dark:bg-paper",
					"md:in-data-library-hidden:ms-1.5",
					atFront && "max-md:hidden",
				)}
			>
				<div className="relative flex min-h-0 min-w-0 grow flex-col">
					<NotebookPageHeader
						title={leaf?.title === "Search" && phone ? "" : title}
						onTitle={
							leaf?.title === "Calendar" && calendarView !== "years"
								? () => calendarControls.zoomOut()
								: undefined
						}
						actions={
							leaf?.title === "Search" && phone ? (
								<span className="block w-[calc(100vw-5rem)] max-w-full">
									<SearchHeaderField />
								</span>
							) : leaf?.title === "Calendar" ? (
								<CalendarHeaderTools />
							) : leaf?.title === "Graph" ? (
								<GraphHeaderTools />
							) : leaf?.title === "Recently deleted" ? (
								<TrashHeaderTools />
							) : showList && folder?.database?.enabled && !note ? (
								<DatabaseHeaderTools folder={folder} />
							) : showList &&
								(atFront || folderId) &&
								!folder?.database?.enabled ? (
								<>
									{folderId && byId.get(folderId)?.book && (
										<BookPageButton id={folderId} />
									)}
									{folderId && (
										<span className="contents max-md:hidden">
											<MindMapButton id={folderId} />
										</span>
									)}
									{!(folderId && byId.get(folderId)?.book) && (
										<GalleryArrangement />
									)}
								</>
							) : undefined
						}
						history={
							bookItem && bookTitle ? (
								<BookActions id={bookItem.id} title={bookTitle} />
							) : note ? (
								<NoteHeaderTools note={note} notebook={notebook} />
							) : undefined
						}
						folderName={note ? folder?.name : undefined}
						trail={
							bookItem || authorName
								? [
										{ id: LIBRARY_CRUMB, name: "Library" },
										...(fromAuthor
											? [{ id: AUTHOR_CRUMB + fromAuthor, name: fromAuthor }]
											: []),
									]
								: note
									? trailOf(byId, note.parentId)
									: showList && folderId && folder
										? trailOf(byId, folder.parentId)
										: undefined
						}
						onOpenFolder={(id) =>
							id === LIBRARY_CRUMB
								? void navigate({ to: "/books/library" })
								: id.startsWith(AUTHOR_CRUMB)
									? void navigate({
											to: "/books/author/$name",
											params: { name: id.slice(AUTHOR_CRUMB.length) },
										})
									: byId.get(id)?.kind === "file"
										? void navigate({ to: "/note/$id", params: { id } })
										: void navigate({ to: "/folder/$id", params: { id } })
						}
						backOnDesktop={note !== undefined}
						onCreate={
							showList && !(folderId && byId.get(folderId)?.book)
								? () =>
										notebook.create(
											listFolderId === ALL_NOTES_ID ? null : listFolderId,
										)
								: undefined
						}
						onBack={() =>
							settingsOpen
								? void navigate({
										to: "/settings/$section",
										params: { section: "general" },
									})
								: note?.parentId
									? byId.get(note.parentId)?.kind === "file"
										? void navigate({
												to: "/note/$id",
												params: { id: note.parentId },
											})
										: void navigate({
												to: "/folder/$id",
												params: { id: note.parentId },
											})
									: notebook.select(null)
						}
						onShowLibrary={() => setLibraryHidden(false)}
					/>
					{/* The page runs up under the glass header, so it makes room for it at the top. */}
					<div className="flex min-h-0 grow pt-(--notebook-safe-top)">
						<div
							className={cn(
								"min-h-0 min-w-0 grow",
								note ? "overflow-hidden" : "overflow-y-auto pt-12",
							)}
						>
							{children}
						</div>
						{note && paperDoc && paperShown === note.id && (
							<div className="hidden min-h-0 w-[min(48%,560px)] shrink-0 pt-12 md:block">
								<PaperPane note={note} doc={paperDoc} />
							</div>
						)}
					</div>
				</div>
			</main>
		</WindowFrame>
	);
}
