import { ChevronLeftIcon } from "@passui/icons/chevron-left";
import { buttonVariants } from "@passui/react/button";
import { cn } from "@passui/react/cn";
import { Text } from "@passui/react/text";
import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { Header } from "@/components/header";
import { WindowControls } from "@/components/window-controls";
import { WindowFrame } from "@/components/window-frame";

export const Route = createFileRoute("/books")({
	component: RouteComponent,
});

function RouteComponent() {
	return (
		<WindowFrame>
			<main className="flex min-w-0 flex-1 flex-col bg-paper">
				<Header>
					<WindowControls />
					<Link
						to="/"
						aria-label="Back to notes"
						className={cn(
							buttonVariants({ variant: "ghost", size: "icon-xs" }),
							"max-md:size-9",
						)}
					>
						<ChevronLeftIcon aria-hidden className="size-5" />
					</Link>
					<Text
						as="h1"
						size="headline"
						weight="semibold"
						data-tauri-drag-region
						className="me-3"
					>
						Books
					</Text>
					<nav aria-label="Books" className="flex gap-1">
						<Link
							to="/books/library"
							className={buttonVariants({ variant: "ghost", size: "sm" })}
							activeProps={{
								className: buttonVariants({ variant: "secondary", size: "sm" }),
							}}
						>
							Library
						</Link>
						<Link
							to="/books/store"
							className={buttonVariants({ variant: "ghost", size: "sm" })}
							activeProps={{
								className: buttonVariants({ variant: "secondary", size: "sm" }),
							}}
						>
							Store
						</Link>
						<Link
							to="/books/search"
							className={buttonVariants({ variant: "ghost", size: "sm" })}
							activeProps={{
								className: buttonVariants({ variant: "secondary", size: "sm" }),
							}}
						>
							Search
						</Link>
					</nav>
				</Header>
				<div className="min-h-0 grow overflow-y-auto">
					<Outlet />
				</div>
			</main>
		</WindowFrame>
	);
}
