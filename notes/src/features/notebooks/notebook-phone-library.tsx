import { CalendarCheckIcon } from "@passui/icons/calendar-check";
import { ChevronRightIcon } from "@passui/icons/chevron-right";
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
import { cn } from "@passui/react/cn";
import { Input } from "@passui/react/input";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetTitle,
} from "@passui/react/sheet";
import { Text } from "@passui/react/text";
import { Link } from "@tanstack/react-router";
import {
	type ReactNode,
	useCallback,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import booksImage from "@/features/notebooks/carousel/books.jpg";
import calendarImage from "@/features/notebooks/carousel/calendar.jpg";
import notesImage from "@/features/notebooks/carousel/notes.jpg";
import templatesImage from "@/features/notebooks/carousel/templates.jpg";
import { CAROUSEL_ART } from "@/features/notebooks/carousel-art";
import type { Artifact } from "@/features/notebooks/notebook";
import { useTreeDrag } from "@/features/notebooks/notebook-drag";
import { NotebookRowActions } from "@/features/notebooks/notebook-row-actions";
import type { Notebook } from "@/features/notebooks/notebook-state";
import { NotebookTags } from "@/features/notebooks/notebook-tags";
import { useDueCount } from "@/features/notebooks/upcoming-page";
import { useKidMode } from "@/features/settings/kid-mode";
import { formatAge } from "@/lib/format-age";
import { useWarmBodies } from "./warm-bodies";

const CARD = "overflow-hidden rounded-2xl border border-separator/60 bg-paper";
const ROUND =
	"grid size-8 shrink-0 place-items-center rounded-full bg-paper text-label shadow-[0_0_0_0.5px_rgba(40,30,0,0.14),0_2px_8px_rgba(40,30,0,0.08)]";

/** A small heading above a card. */
function Label({ children }: { children: ReactNode }) {
	return (
		<Text
			as="p"
			size="footnote"
			weight="semibold"
			tone="secondary"
			className="px-1 pt-3 pb-0"
		>
			{children}
		</Text>
	);
}

/** Whether a section is open, remembered on this device like the desktop sections. */
function useFolded(
	id: string,
	fallback = true,
): [boolean, (open: boolean) => void] {
	const key = `notables:fold:${id}`;
	const [open, setOpen] = useState(() => {
		const saved = localStorage.getItem(key);

		return saved === null ? fallback : saved === "open";
	});

	return [
		open,
		(next) => {
			setOpen(next);
			localStorage.setItem(key, next ? "open" : "folded");
		},
	];
}

/** A section heading that folds its content; an optional action sits at the other end. */
function Fold({
	title,
	open,
	onToggle,
	action,
	children,
}: {
	title: string;
	open: boolean;
	onToggle: () => void;
	action?: ReactNode;
	children: ReactNode;
}) {
	return (
		<>
			<div className="flex items-center justify-between px-1 pt-3 pb-0">
				<button
					type="button"
					aria-expanded={open}
					onClick={onToggle}
					className="-ms-1 flex min-h-7 grow items-center justify-start gap-1 rounded-md px-1 text-start font-semibold text-footnote text-label-secondary"
				>
					{title}
					<ChevronRightIcon
						className={cn(
							"size-3 text-label-tertiary transition-transform",
							open && "rotate-90",
						)}
					/>
				</button>
				{action}
			</div>
			{open && children}
		</>
	);
}

/** A tree-sized row: icon, name, a count and an optional chevron. */
function Row({
	icon,
	name,
	count,
	danger,
	plain,
	children,
}: {
	icon: ReactNode;
	name: string;
	count?: number | string;
	danger?: boolean;
	/** No chevron at the end, for rows that only show something. */
	plain?: boolean;
	children?: ReactNode;
}) {
	return (
		<span
			className={cn(
				"flex h-11 items-center gap-2.5 px-2.5 font-normal text-body text-label",
				danger && "text-danger",
			)}
		>
			<span className={cn("flex shrink-0", !danger && "text-accent-text")}>
				{icon}
			</span>
			<span className="min-w-0 grow truncate">{name}</span>
			{children}
			{count !== undefined && (
				<span className="text-caption text-label-secondary tabular-nums">
					{count}
				</span>
			)}
			{!plain && (
				<ChevronRightIcon className="size-4 shrink-0 text-label-tertiary" />
			)}
		</span>
	);
}

/**
 * A folder or note in the tree, as desktop draws it: the dim fill spans the full
 * width on every row, and only what is inside the row steps in with its depth.
 */
function FolderRow({
	folder,
	depth,
	notebook,
	dragFor,
}: {
	folder: Artifact;
	depth: number;
	notebook: Notebook;
	dragFor: ReturnType<typeof useTreeDrag>;
}) {
	const [open, setOpen] = useFolded(`folder:${folder.id}`, false);
	const drag = dragFor(folder);
	// A row held over a closed folder asks it to open (see the drag hook).
	useEffect(() => {
		const opens = (e: Event) => {
			if ((e as CustomEvent<string>).detail === folder.id) setOpen(true);
		};
		window.addEventListener("notables:open-folder", opens);
		return () => window.removeEventListener("notables:open-folder", opens);
	});
	const inside = notebook.childrenOf(folder.id).filter((a) => !a.isTemplate);
	const isFolder = folder.kind === "folder";
	// An unfolded folder reads stronger than the rest, so the open branches of the tree show at a glance.
	const unfolded = open && inside.length > 0;
	const seen = useRef(false);
	if (open) seen.current = true;
	// The options and add buttons show on an unfolded folder and on every note or folder inside one.
	const actions = unfolded || depth > 0;

	return (
		<>
			<div
				{...drag.target}
				className={cn(
					"group/row relative flex h-11 items-center rounded-xl pe-0.5 text-body text-label transition-[background-color,transform] duration-150 active:scale-[0.985] active:bg-fill",
					unfolded ? "bg-fill font-medium" : "bg-fill/60",
				)}
				style={{ paddingInlineStart: `${0.625 + depth * 1.25}rem` }}
			>
				<button
					type="button"
					{...drag.source}
					className={cn(
						"flex h-full min-w-0 grow items-center gap-2.5 text-start",
						actions && inside.length === 0 && "me-14",
					)}
					onClick={() =>
						isFolder
							? notebook.openFolder(folder.id)
							: notebook.select(folder.id)
					}
				>
					{isFolder ? (
						<FolderIcon className="size-5 shrink-0 fill-accent text-accent" />
					) : (
						<NoteIcon className="size-5 shrink-0 text-label-tertiary" />
					)}
					<span className="min-w-0 grow truncate">{folder.name}</span>
				</button>
				{inside.length > 0 && (
					<button
						type="button"
						aria-label={`${open ? "Collapse" : "Expand"} ${folder.name}`}
						aria-expanded={open}
						className={cn(
							"grid size-11 shrink-0 place-items-center rounded-full text-label-tertiary",
							actions && "me-14",
						)}
						onClick={() => setOpen(!open)}
					>
						<ChevronRightIcon
							className={cn(
								"size-3.5 transition-transform",
								open && "rotate-90",
							)}
						/>
					</button>
				)}
				{actions && (
					<NotebookRowActions
						notebook={notebook}
						artifact={folder}
						onAdd={(kind) =>
							void (kind === "folder"
								? notebook.createFolder(folder.id)
								: notebook.create(folder.id))
						}
					/>
				)}
			</div>
			{/* The children stay mounted once opened so folding them away can animate. */}
			{(open || seen.current) && inside.length > 0 && (
				<div
					inert={!open}
					className={cn(
						"grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none",
						open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
					)}
				>
					<div className="flex min-h-0 flex-col gap-px overflow-hidden">
						{inside.map((child) => (
							<FolderRow
								key={child.id}
								folder={child}
								depth={depth + 1}
								notebook={notebook}
								dragFor={dragFor}
							/>
						))}
					</div>
				</div>
			)}
		</>
	);
}

type Shortcut = {
	to: "/search" | "/upcoming" | "/all" | "/books" | "/templates";
	name: string;
	icon: ReactNode;
	/** One line under the name, shown on the card in focus. */
	caption: string;
	/** The picture that fills the card. */
	art?: ReactNode;
	/** A photo that fills the card; used instead of the drawn picture when there is one. */
	image?: string;
	/** Gradient behind the picture. */
	tone: string;
	count?: number | string;
};

const CAROUSEL = {
	/** Width of the card in focus, of the ones beside it, and of the slivers at the edges. */
	/** Space kept clear at each side of the row; no card is ever drawn in it. */
	margin: 16,
	medium: 104,
	small: 48,
	height: 208,
	gap: 1,
};

/**
 * The width a card has when it sits `away` places from the one in focus
 * (fractional while scrolling). `end` is 0 until the focus passes the third
 * card from the last, then rises to 2: the cards before the focus come back as
 * a pill and a partial card, so the last cards still fill the row end to end.
 */
function cardWidth(away: number, large: number, end: number) {
	const { medium, small } = CAROUSEL;
	if (away >= 3) return 0;
	if (away >= 2) return small * (3 - away);
	if (away >= 1) return medium + (small - medium) * (away - 1);
	if (away >= 0) return large + (medium - large) * away;
	// Cards already scrolled past shrink away, or settle as the pill and partial card at the end.
	const near = end <= 1 ? small * end : small + (medium - small) * (end - 1);
	const far = end <= 1 ? 0 : small * (end - 1);
	if (away >= -1) return large + (near - large) * -away;
	if (away >= -2) return near + (far - near) * (-away - 1);
	return 0;
}

/**
 * The shortcuts as a Material 3 multi-browse carousel: one large card in focus,
 * medium ones beside it and small slivers at the edges. Scrolling hands the size
 * from one card to the next, and the row always settles with a card in focus.
 * The cards are placed from the scroll position, not by the browser's layout, so
 * their sizes can change every frame without the snapping fighting back.
 */
function ShortcutCarousel({ items }: { items: Shortcut[] }) {
	const scroller = useRef<HTMLDivElement>(null);
	const cards = useRef<(HTMLAnchorElement | null)[]>([]);
	const [view, setView] = useState(0);
	const stride = CAROUSEL.medium + CAROUSEL.gap;
	const first = 0;

	const place = useCallback(() => {
		const box = scroller.current;
		if (!box || view === 0) return;
		const { gap, margin, medium, small } = CAROUSEL;
		// The three cards in view fill the lane from margin to margin exactly.
		const large = view - margin * 2 - medium - small - gap * 2;
		const u = box.scrollLeft / stride;
		const end = Math.max(0, Math.min(2, u - (items.length - 3)));
		const widths = items.map((_, i) => cardWidth(i - u, large, end));
		// Cards are laid from the left margin; one with no width takes no gap, so nothing jumps as it appears.
		const lefts: number[] = [];
		let edge = margin;
		for (const w of widths) {
			lefts.push(edge);
			edge += w + gap * Math.min(1, w / 8);
		}
		const shift = 0;
		items.forEach((_, i) => {
			const card = cards.current[i];
			if (!card) return;
			card.style.width = `${widths[i]}px`;
			card.style.transform = `translate3d(${lefts[i] + shift}px,0,0)`;
			const badge = card.querySelector<HTMLElement>("[data-badge]");
			if (badge) {
				badge.style.opacity = String(
					Math.max(0, Math.min(1, (widths[i] - 140) / 50)),
				);
			}
			// The name fades out as its card becomes a sliver.
			const label = card.lastElementChild as HTMLElement | null;
			if (label) {
				label.style.opacity = String(
					Math.max(0, Math.min(1, (widths[i] - 140) / 50)),
				);
			}
		});
	}, [items, stride, view]);

	useLayoutEffect(() => {
		const box = scroller.current;
		if (!box) return;
		const measure = () => setView(box.clientWidth);
		measure();
		const watch = new ResizeObserver(measure);
		watch.observe(box);
		return () => watch.disconnect();
	}, []);

	// It opens on the middle card.
	useLayoutEffect(() => {
		const box = scroller.current;
		if (box && view > 0) box.scrollLeft = first * stride;
		place();
	}, [first, stride, view, place]);

	return (
		<div
			ref={scroller}
			onScroll={() => requestAnimationFrame(place)}
			style={{ height: CAROUSEL.height }}
			className="-mx-4 mt-2 mb-1 snap-x snap-mandatory overflow-x-auto overscroll-x-contain [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
		>
			<div
				className="relative h-full"
				style={{ width: view + (items.length - 1) * stride }}
			>
				{items.map((item, i) => (
					<span
						key={item.to}
						aria-hidden
						className="absolute top-0 h-full snap-center snap-always"
						style={{ left: i * stride + (view - stride) / 2, width: stride }}
					/>
				))}
				<div
					className="sticky start-0 h-full overflow-hidden"
					style={{
						width: view,
						clipPath: `inset(0 ${CAROUSEL.margin}px)`,
					}}
				>
					{items.map((item, i) => (
						<Link
							key={item.to}
							to={item.to}
							ref={(el) => {
								cards.current[i] = el;
							}}
							onClick={(event) => {
								// A card off to the side first slides into focus; the one in focus opens.
								const box = scroller.current;
								if (box && Math.abs(box.scrollLeft - i * stride) > stride / 3) {
									event.preventDefault();
									box.scrollTo({ left: i * stride, behavior: "smooth" });
								}
							}}
							className={cn(
								"absolute top-0 left-0 h-full overflow-hidden rounded-[1.75rem] bg-gradient-to-br text-white will-change-transform",
								item.tone,
							)}
						>
							<span className="absolute inset-0">
								{item.image ? (
									<img
										src={item.image}
										alt=""
										draggable={false}
										className="size-full object-cover"
									/>
								) : (
									item.art
								)}
							</span>
							{/* The title sits on a band that blurs more toward the bottom edge, so it reads as part of the picture. */}
							<span className="absolute inset-x-0 bottom-0 h-32 backdrop-blur-[2px] [mask-image:linear-gradient(to_top,black,transparent)]" />
							<span className="absolute inset-x-0 bottom-0 h-24 backdrop-blur-md [mask-image:linear-gradient(to_top,black_30%,transparent)]" />
							<span className="absolute inset-x-0 bottom-0 h-16 backdrop-blur-xl [mask-image:linear-gradient(to_top,black_20%,transparent)]" />
							<span className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/65 via-black/25 to-transparent" />
							{item.count !== undefined && (
								<span
									data-badge
									className="absolute end-3 top-3 min-w-6 rounded-full bg-white/95 px-2 text-center font-semibold text-[12px] text-accent-text leading-6 tabular-nums"
								>
									{item.count}
								</span>
							)}
							<span className="absolute start-4 bottom-4 flex w-48 flex-col">
								<span className="whitespace-nowrap font-semibold text-title3 leading-tight">
									{item.name}
								</span>
								<span className="whitespace-nowrap text-footnote text-white/80">
									{item.caption}
								</span>
							</span>
						</Link>
					))}
				</div>
			</div>
		</div>
	);
}

/**
 * The Library on a phone, as the Library board draws it: cards of rows with
 * counts, the notebook's folders, Recently deleted and the tags.
 * It reads the same notebook as the desktop tree beside the page.
 */
export function NotebookPhoneLibrary({ notebook }: { notebook: Notebook }) {
	const due = useDueCount();
	const [notebookOpen, setNotebookOpen] = useFolded("phone-notebook");
	const [recentsOpen, setRecentsOpen] = useFolded("phone-recents");
	// A folder is only made once it has a name, so no empty "Untitled" is left behind.
	const [naming, setNaming] = useState(false);
	const [folderName, setFolderName] = useState("");
	const makeFolder = () => {
		if (!folderName.trim()) return;
		void notebook.createFolder(null, folderName);
		setFolderName("");
		setNaming(false);
	};
	const kid = useKidMode();
	const dragFor = useTreeDrag(notebook, (id) =>
		window.dispatchEvent(
			new CustomEvent("notables:open-folder", { detail: id }),
		),
	);
	const { artifacts } = notebook;
	const recent = notebook.recent.slice(0, 6);
	useWarmBodies(
		recent.map((r) => r.artifact),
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
	const shortcuts: Shortcut[] = [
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
			to: "/all",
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
				] as Shortcut[])),
	];

	return (
		<div className="relative flex min-h-0 grow flex-col md:hidden">
			<Sheet
				open={naming}
				side="bottom"
				onOpenChange={({ open }) => setNaming(open)}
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
						onChange={(e) => setFolderName(e.target.value)}
						onKeyDown={(e) => e.key === "Enter" && makeFolder()}
					/>
					<Button disabled={!folderName.trim()} onClick={makeFolder}>
						Create
					</Button>
				</SheetContent>
			</Sheet>
			<header className="absolute inset-x-0 top-0 z-20 flex h-12 items-center bg-(--window)/65 px-4 backdrop-blur-xl backdrop-saturate-150">
				<div className="flex w-full items-center justify-between">
					<Text
						as="h1"
						weight="bold"
						className="px-1 text-[22px]! leading-7! font-semibold! tracking-tight"
					>
						Notables
					</Text>
					<span className="flex gap-1.5">
						<Link
							to="/settings/$section"
							params={{ section: "general" }}
							aria-label="Settings"
							className={ROUND}
						>
							<SettingsIcon className="size-4" />
						</Link>
					</span>
				</div>
			</header>

			<div className="flex min-h-0 grow flex-col overflow-y-auto overscroll-contain px-4 pt-12 pb-6 *:shrink-0">
				<ShortcutCarousel items={shortcuts} />
				{pinned.length > 0 && (
					<>
						<Label>Pinned</Label>
						<div className={CARD}>
							{pinned.map((item) => (
								<button
									key={item.id}
									type="button"
									className="block w-full text-start"
									data-note-target={item.id}
									onClick={() => notebook.select(item.id)}
								>
									<Row
										icon={
											item.kind === "folder" ? (
												<FolderIcon className="size-[18px] fill-accent text-accent" />
											) : (
												<NoteIcon className="size-[18px]" />
											)
										}
										name={item.name}
									/>
								</button>
							))}
						</div>
					</>
				)}
				<Fold
					title="Notebook"
					open={notebookOpen}
					onToggle={() => setNotebookOpen(!notebookOpen)}
					action={
						!kid && (
							<button
								type="button"
								aria-label="New folder"
								className="grid size-7 place-items-center rounded-full text-accent-text"
								onClick={() => setNaming(true)}
							>
								<PlusSignIcon className="size-[18px]" />
							</button>
						)
					}
				>
					<div className="flex flex-col gap-px">
						{folders.map((folder) => (
							<FolderRow
								key={folder.id}
								folder={folder}
								depth={0}
								notebook={notebook}
								dragFor={dragFor}
							/>
						))}
					</div>
				</Fold>

				<Fold
					title="Recents"
					open={recentsOpen}
					onToggle={() => setRecentsOpen(!recentsOpen)}
				>
					<div className="flex flex-col gap-px">
						{recent.length === 0 && (
							<div className="rounded-xl bg-fill/60">
								<Row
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
								className="block w-full rounded-xl bg-fill/60 text-start active:bg-fill"
								data-note-target={note.id}
								onClick={() => notebook.select(note.id)}
							>
								<Row
									icon={<NoteIcon className="size-5" />}
									name={note.name}
									count={formatAge(at, Date.now())}
									plain
								/>
							</button>
						))}
					</div>
				</Fold>

				{!kid && (
					<div className="mt-4 rounded-xl bg-fill/60">
						<Link to="/trash" className="block rounded-xl active:bg-fill">
							<Row
								icon={<TrashIcon className="size-5" />}
								name="Recently deleted"
								count="30d"
								plain
								danger
							/>
						</Link>
					</div>
				)}

				{!kid && (
					<div className="-ms-1 mt-1">
						<NotebookTags notebook={notebook} />
					</div>
				)}
			</div>
		</div>
	);
}
