import { ChevronRightIcon } from "@passui/icons/chevron-right";
import { HeadphonesIcon } from "@passui/icons/headphones";
import { HomeIcon } from "@passui/icons/home";
import { LibraryIcon } from "@passui/icons/library";
import { NoteIcon } from "@passui/icons/note";
import { SearchIcon } from "@passui/icons/search";
import { StoreIcon } from "@passui/icons/store";
import { cn } from "@passui/react/cn";
import {
	SidebarGroup,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
} from "@passui/react/sidebar";
import { Text } from "@passui/react/text";
import { Link, useRouterState } from "@tanstack/react-router";
import { type ComponentType, useState } from "react";
import { INDENT } from "@/features/notebooks/notebook-styles";
import { formatAge } from "@/lib/format-age";
import { useBooks } from "./book";
import { BookCover } from "./book-cover";
import { NewBook } from "./new-book";
import { onShelf, type Shelf, useReadingAll } from "./reading-all";

type Icon = ComponentType<{ className?: string }>;

const MAIN: { to: string; label: string; icon: Icon; keys: string }[] = [
	{ to: "/books", label: "Home", icon: HomeIcon, keys: "⌘1" },
	{ to: "/books/library", label: "Library", icon: LibraryIcon, keys: "⌘2" },
	{ to: "/books/store", label: "Store", icon: StoreIcon, keys: "⌘3" },
	{
		to: "/books/audiobooks",
		label: "Audiobooks",
		icon: HeadphonesIcon,
		keys: "⌘4",
	},
];

const SHELVES: { id: Shelf; label: string }[] = [
	{ id: "reading", label: "Reading" },
	{ id: "listening", label: "Listening" },
	{ id: "saved", label: "Saved" },
	{ id: "following", label: "Following" },
	{ id: "finished", label: "Finished" },
];

const HEADING = "sticky top-0 z-10 bg-(--window) py-1 ps-2" as const;

function Meta({ children }: { children: string | number }) {
	return (
		<Text
			as="span"
			size="caption2"
			tone="secondary"
			className="shrink-0 whitespace-nowrap"
		>
			{children}
		</Text>
	);
}

/**
 * The Books side is the Notes side seen in a mirror: the same actions, then the
 * sections, then the tree of shelves and the books on them, then recents. Only
 * the uses differ, and Notebook sits where Books sits on the other side.
 */
export function BooksSidebar() {
	const path = useRouterState({ select: (s) => s.location.pathname });
	const { data: books = [] } = useBooks();
	const all = useReadingAll(books);
	const [open, setOpen] = useState<Set<Shelf>>(new Set(["reading"]));
	const recents = all
		.filter((b) => b.at > 0)
		.sort((a, b) => b.at - a.at)
		.slice(0, 4);

	return (
		<>
			<SidebarGroup>
				<SidebarMenu>
					<SidebarMenuItem>
						<NewBook row />
					</SidebarMenuItem>
					<SidebarMenuItem>
						<SidebarMenuButton
							size="sm"
							icon={<SearchIcon className="size-4" />}
							badge={<Meta>⌘K</Meta>}
							render={<Link to="/search" />}
						>
							Search
						</SidebarMenuButton>
					</SidebarMenuItem>
					<SidebarMenuItem>
						<SidebarMenuButton
							size="sm"
							icon={<NoteIcon className="size-4" />}
							render={<Link to="/" />}
						>
							Notebook
						</SidebarMenuButton>
					</SidebarMenuItem>
				</SidebarMenu>
			</SidebarGroup>

			<SidebarGroup>
				<SidebarMenu>
					{MAIN.map((row) => (
						<SidebarMenuItem key={row.to}>
							<SidebarMenuButton
								size="sm"
								isActive={path === row.to}
								icon={<row.icon className="size-4" />}
								badge={<Meta>{row.keys}</Meta>}
								render={<Link to={row.to} />}
							>
								{row.label}
							</SidebarMenuButton>
						</SidebarMenuItem>
					))}
				</SidebarMenu>
			</SidebarGroup>

			<SidebarGroup>
				<Text
					as="h2"
					size="caption"
					tone="secondary"
					weight="medium"
					className={HEADING}
				>
					Library
				</Text>
				<SidebarMenu>
					{SHELVES.map(({ id, label }) => {
						const items = onShelf(id, all);
						const isOpen = open.has(id);
						return (
							<SidebarMenuItem key={id}>
								<div className="group/row relative rounded-lg">
									<SidebarMenuButton
										className="text-start"
										size="sm"
										style={{ paddingInlineStart: 8 }}
										icon={
											<span className="relative grid size-4 shrink-0 place-items-center">
												<LibraryIcon className="size-4 text-accent transition-opacity duration-(--duration-instant) group-hover/row:opacity-0" />
												<ChevronRightIcon
													className={cn(
														"absolute size-4 text-label-tertiary opacity-0 transition-[opacity,rotate] duration-(--duration-fast) ease-standard group-hover/row:opacity-100 motion-reduce:transition-none",
														isOpen && "rotate-90",
													)}
												/>
											</span>
										}
										badge={
											<span className="group-hover/row:hidden">
												<Meta>{items.length}</Meta>
											</span>
										}
										render={
											<button
												type="button"
												aria-expanded={isOpen}
												onClick={() =>
													setOpen((current) => {
														const next = new Set(current);
														if (!next.delete(id)) next.add(id);
														return next;
													})
												}
											/>
										}
									>
										<span className="truncate">{label}</span>
									</SidebarMenuButton>
								</div>
								{isOpen &&
									items.map((item) => {
										const { book } = item.contents;
										const title = book.book?.title || book.name;
										return (
											<SidebarMenuButton
												key={book.id}
												className="text-start"
												size="sm"
												style={{ paddingInlineStart: 8 + INDENT }}
												icon={
													<BookCover
														title={title}
														small
														className="w-3.5 rounded-[3px] shadow-none"
													/>
												}
												badge={<Meta>{formatAge(item.at, Date.now())}</Meta>}
												render={
													<Link to="/books/read/$id" params={{ id: book.id }} />
												}
											>
												<span className="truncate">{title}</span>
											</SidebarMenuButton>
										);
									})}
							</SidebarMenuItem>
						);
					})}
				</SidebarMenu>
			</SidebarGroup>

			{recents.length > 0 && (
				<SidebarGroup>
					<Text
						as="h2"
						size="caption"
						tone="secondary"
						weight="medium"
						className={HEADING}
					>
						Recents
					</Text>
					<SidebarMenu>
						{recents.map((item) => {
							const { book } = item.contents;
							return (
								<SidebarMenuItem key={book.id}>
									<SidebarMenuButton
										className="text-start"
										size="sm"
										icon={<NoteIcon className="size-4" />}
										badge={<Meta>{formatAge(item.at, Date.now())}</Meta>}
										render={
											<Link to="/books/read/$id" params={{ id: book.id }} />
										}
									>
										<span className="truncate">
											{item.chapter ? `${item.chapter} · ` : ""}
											{book.book?.title || book.name}
										</span>
									</SidebarMenuButton>
								</SidebarMenuItem>
							);
						})}
					</SidebarMenu>
				</SidebarGroup>
			)}
		</>
	);
}
