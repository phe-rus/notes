import { BookIcon } from "@passui/icons/book";
import { ChevronDownIcon } from "@passui/icons/chevron-down";
import { ChevronRightIcon } from "@passui/icons/chevron-right";
import { HeadphonesIcon } from "@passui/icons/headphones";
import { HomeIcon } from "@passui/icons/home";
import { LibraryIcon } from "@passui/icons/library";
import { NoteIcon } from "@passui/icons/note";
import { SearchIcon } from "@passui/icons/search";
import { StoreIcon } from "@passui/icons/store";
import {
	SidebarGroup,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
} from "@passui/react/sidebar";
import { Text } from "@passui/react/text";
import { Link, useRouterState } from "@tanstack/react-router";
import { type ComponentType, useState } from "react";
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

function Keys({ children }: { children: string }) {
	return (
		<Text as="span" size="caption" tone="secondary">
			{children}
		</Text>
	);
}

/**
 * The Books side of the sidebar, as the design draws it: Notebook to go back,
 * Home, Library, Store, Audiobooks and Search, then your shelves with the books
 * on them, then what you read last.
 */
export function BooksSidebar() {
	const path = useRouterState({ select: (s) => s.location.pathname });
	const { data: books = [] } = useBooks();
	const all = useReadingAll(books);
	const [open, setOpen] = useState<Set<Shelf>>(new Set(["reading"]));
	const recents = all
		.filter((b) => b.at > 0)
		.sort((a, b) => b.at - a.at)
		.slice(0, 3);

	return (
		<>
			<SidebarGroup>
				<SidebarMenu>
					<SidebarMenuItem>
						<SidebarMenuButton
							size="sm"
							icon={<NoteIcon className="size-4" />}
							render={<Link to="/" />}
						>
							Notebook
						</SidebarMenuButton>
					</SidebarMenuItem>
					{MAIN.map((row) => (
						<SidebarMenuItem key={row.to}>
							<SidebarMenuButton
								size="sm"
								isActive={path === row.to}
								icon={<row.icon className="size-4" />}
								badge={<Keys>{row.keys}</Keys>}
								render={<Link to={row.to} />}
							>
								{row.label}
							</SidebarMenuButton>
						</SidebarMenuItem>
					))}
					<SidebarMenuItem>
						<SidebarMenuButton
							size="sm"
							icon={<SearchIcon className="size-4" />}
							badge={<Keys>⌘K</Keys>}
							render={<Link to="/search" />}
						>
							Search
						</SidebarMenuButton>
					</SidebarMenuItem>
				</SidebarMenu>
			</SidebarGroup>

			<SidebarGroup>
				<div className="flex items-center justify-between ps-2">
					<Text as="h2" size="footnote" tone="secondary" weight="medium">
						Library
					</Text>
					<NewBook compact />
				</div>
				<SidebarMenu>
					{SHELVES.map(({ id, label }) => {
						const items = onShelf(id, all);
						const isOpen = open.has(id) && items.length > 0;
						return (
							<SidebarMenuItem key={id}>
								<SidebarMenuButton
									className="justify-start text-start"
									size="sm"
									icon={
										<span className="flex items-center gap-1">
											<span className="grid size-3 place-items-center text-label-tertiary">
												{items.length > 0 &&
													(isOpen ? (
														<ChevronDownIcon className="size-3" />
													) : (
														<ChevronRightIcon className="size-3" />
													))}
											</span>
											<BookIcon className="size-4" />
										</span>
									}
									render={
										<button
											type="button"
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
									<span className="flex-1 truncate text-start">{label}</span>
								</SidebarMenuButton>
								{isOpen &&
									items.map((item) => {
										const { book } = item.contents;
										return (
											<div key={book.id} className="ps-5">
												<SidebarMenuButton
													size="sm"
													icon={
														<BookCover
															title={book.book?.title || book.name}
															small
															className="w-4 rounded-sm shadow-none"
														/>
													}
													render={
														<Link
															to="/books/read/$id"
															params={{ id: book.id }}
														/>
													}
												>
													<span className="truncate">
														{book.book?.title || book.name}
													</span>
												</SidebarMenuButton>
											</div>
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
						size="footnote"
						tone="secondary"
						weight="medium"
						className="ps-2"
					>
						Recents
					</Text>
					<SidebarMenu>
						{recents.map((item) => {
							const { book } = item.contents;
							return (
								<SidebarMenuItem key={book.id}>
									<SidebarMenuButton
										size="sm"
										icon={<BookIcon className="size-4" />}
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
