import { IconButton } from "@notables/kernel/components/icon-button";
import { BookIcon } from "@passui/icons/book";
import { ChevronLeftIcon } from "@passui/icons/chevron-left";
import { ChevronRightIcon } from "@passui/icons/chevron-right";
import { ClockIcon } from "@passui/icons/clock";
import { FolderIcon } from "@passui/icons/folder";
import { SearchIcon } from "@passui/icons/search";
import { SettingsIcon } from "@passui/icons/settings";
import { SidebarIcon } from "@passui/icons/sidebar";
import { Avatar, AvatarFallback } from "@passui/react/avatar";
import { buttonVariants } from "@passui/react/button";
import {
	Sidebar,
	SidebarGroup,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
} from "@passui/react/sidebar";
import { Text } from "@passui/react/text";
import {
	createFileRoute,
	Link,
	Outlet,
	useCanGoBack,
	useRouter,
	useRouterState,
} from "@tanstack/react-router";
import { useEffect } from "react";
import { WindowControls } from "@/components/window-controls";
import { WindowFrame } from "@/components/window-frame";
import { NewBook } from "@/features/books/new-book";

export const Route = createFileRoute("/books")({
	component: RouteComponent,
});

const SECTIONS = [
	{ to: "/books/home", label: "Home", icon: ClockIcon },
	{ to: "/books/library", label: "All books", icon: BookIcon },
] as const;

/** The same left rail as Notes: window controls, actions, then the sections. */
function RouteComponent() {
	const path = useRouterState({ select: (s) => s.location.pathname });
	const router = useRouter();
	const canGoBack = useCanGoBack();
	const setHidden = (hidden: boolean) => {
		document.documentElement.toggleAttribute("data-library-hidden", hidden);
		document
			.querySelector('aside[aria-label="Books"]')
			?.toggleAttribute("inert", hidden);
	};
	useEffect(
		() => () => document.documentElement.removeAttribute("data-library-hidden"),
		[],
	);

	return (
		<WindowFrame>
			<aside
				aria-label="Books"
				className="w-64 shrink-0 select-none overflow-hidden max-md:hidden md:transition-[width] md:duration-(--spring-smooth-duration) md:ease-(--spring-smooth) md:in-data-library-hidden:w-0 motion-reduce:transition-none"
			>
				<div className="flex h-full w-64 flex-col px-2 pb-2">
					<div
						data-tauri-drag-region
						className="flex h-12 shrink-0 items-center gap-1"
					>
						<WindowControls />
						<IconButton label="Hide library" onClick={() => setHidden(true)}>
							<SidebarIcon />
						</IconButton>
						<IconButton
							label="Back"
							disabled={!canGoBack}
							onClick={() => router.history.back()}
						>
							<ChevronLeftIcon />
						</IconButton>
						<IconButton
							label="Forward"
							onClick={() => router.history.forward()}
						>
							<ChevronRightIcon />
						</IconButton>
					</div>
					<Sidebar aria-label="Library" className="min-h-0 flex-1 gap-2">
						<SidebarGroup>
							<SidebarMenu>
								<SidebarMenuItem>
									<NewBook />
								</SidebarMenuItem>
								<SidebarMenuItem>
									<SidebarMenuButton
										size="sm"
										isActive={path === "/books/search"}
										icon={<SearchIcon className="size-4" />}
										render={<Link to="/books/search" />}
									>
										Search
									</SidebarMenuButton>
								</SidebarMenuItem>
								<SidebarMenuItem>
									<SidebarMenuButton
										size="sm"
										icon={<FolderIcon className="size-4" />}
										render={<Link to="/" />}
									>
										Notes
									</SidebarMenuButton>
								</SidebarMenuItem>
							</SidebarMenu>
						</SidebarGroup>
						<div className="flex min-h-0 grow flex-col gap-4 overflow-y-auto">
							<SidebarGroup>
								<Text
									as="h2"
									size="caption"
									tone="secondary"
									weight="medium"
									className="py-1 ps-2"
								>
									Books
								</Text>
								<SidebarMenu>
									{SECTIONS.map(({ to, label, icon: Icon }) => (
										<SidebarMenuItem key={to}>
											<SidebarMenuButton
												size="sm"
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
						</div>
						<footer className="flex h-8 shrink-0 items-center gap-2 px-2">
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
								className={buttonVariants({
									variant: "ghost",
									size: "icon-xs",
								})}
							>
								<SettingsIcon className="size-4" />
							</Link>
						</footer>
					</Sidebar>
				</div>
			</aside>
			<main className="squircle shadow-[inset_0_0_0_0.5px_color-mix(in_srgb,var(--color-glass-rim)_55%,transparent),inset_0_0.5px_0_var(--color-glass-specular)] [--squircle-radius:0.625rem] m-1.5 ms-0 flex min-w-0 flex-1 flex-col overflow-hidden bg-background max-md:m-0 max-md:[--squircle-radius:0px] md:in-data-library-hidden:ms-1.5 dark:bg-paper">
				<div className="relative min-h-0 grow overflow-y-auto">
					<Outlet />
				</div>
			</main>
		</WindowFrame>
	);
}
