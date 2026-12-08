import { BookIcon } from "@passui/icons/book";
import { ChevronLeftIcon } from "@passui/icons/chevron-left";
import { ClockIcon } from "@passui/icons/clock";
import { SearchIcon } from "@passui/icons/search";
import { buttonVariants } from "@passui/react/button";
import { cn } from "@passui/react/cn";
import {
	Sidebar,
	SidebarGroup,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
} from "@passui/react/sidebar";
import {
	createFileRoute,
	Link,
	Outlet,
	useRouterState,
} from "@tanstack/react-router";
import { WindowControls } from "@/components/window-controls";
import { WindowFrame } from "@/components/window-frame";
import { NewBook } from "@/features/books/new-book";

export const Route = createFileRoute("/books")({
	component: RouteComponent,
});

const SECTIONS = [
	{ to: "/books/home", label: "Home", icon: ClockIcon },
	{ to: "/books/library", label: "Library", icon: BookIcon },
] as const;
const TABS = [
	...SECTIONS,
	{ to: "/books/search", label: "Search", icon: SearchIcon },
] as const;

/** Books beside the notes: the same left rail, with Home, Library and Search in it. */
function RouteComponent() {
	const path = useRouterState({ select: (s) => s.location.pathname });

	return (
		<WindowFrame>
			<aside
				aria-label="Books"
				className="w-64 shrink-0 select-none max-md:hidden"
			>
				<div className="flex h-full w-full flex-col px-2 pb-2">
					<div
						data-tauri-drag-region
						className="flex h-12 shrink-0 items-center gap-1"
					>
						<WindowControls />
						<Link
							to="/"
							aria-label="Back to notes"
							className={buttonVariants({ variant: "ghost", size: "icon-xs" })}
						>
							<ChevronLeftIcon aria-hidden />
						</Link>
					</div>
					<Sidebar aria-label="Books" className="min-h-0 flex-1 gap-2">
						<SidebarGroup>
							<SidebarMenu>
								<SidebarMenuItem>
									<NewBook />
								</SidebarMenuItem>
								<SidebarMenuItem>
									<SidebarMenuButton
										size="sm"
										className="text-start"
										isActive={path === "/books/search"}
										icon={<SearchIcon className="size-4" />}
										render={<Link to="/books/search" />}
									>
										Search
									</SidebarMenuButton>
								</SidebarMenuItem>
							</SidebarMenu>
						</SidebarGroup>
						<SidebarGroup>
							<SidebarMenu>
								{SECTIONS.map(({ to, label, icon: Icon }) => (
									<SidebarMenuItem key={to}>
										<SidebarMenuButton
											size="sm"
											className="text-start"
											isActive={path === to}
											icon={<Icon className="size-4" />}
											render={<Link to={to} />}
										>
											{label}
										</SidebarMenuButton>
									</SidebarMenuItem>
								))}
							</SidebarMenu>
						</SidebarGroup>
					</Sidebar>
				</div>
			</aside>
			<main className="squircle shadow-[inset_0_0_0_0.5px_color-mix(in_srgb,var(--color-glass-rim)_55%,transparent),inset_0_0.5px_0_var(--color-glass-specular)] [--squircle-radius:0.625rem] m-1.5 ms-0 flex min-w-0 flex-1 flex-col overflow-hidden bg-background max-md:m-0 max-md:[--squircle-radius:0px] dark:bg-paper">
				<nav aria-label="Books" className="flex gap-1 p-2 md:hidden">
					{TABS.map(({ to, label }) => (
						<Link
							key={to}
							to={to}
							className={cn(
								buttonVariants({
									variant: path === to ? "secondary" : "ghost",
									size: "sm",
								}),
							)}
						>
							{label}
						</Link>
					))}
				</nav>
				<div className="relative min-h-0 grow overflow-y-auto">
					<Outlet />
				</div>
			</main>
		</WindowFrame>
	);
}
