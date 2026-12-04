import { createFileRoute, Outlet } from "@tanstack/react-router";
import { SidebarProvider } from "@/components/sidebar/provider";

export const Route = createFileRoute("/_notes")({
	component: RouteComponent,
});

function RouteComponent() {
	return (
		<SidebarProvider>
			<Outlet />
		</SidebarProvider>
	);
}
