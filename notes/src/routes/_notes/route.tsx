import { createFileRoute, Outlet } from "@tanstack/react-router";
import { NotebookSidebar } from "@/features/notebooks/notebook-sidebar";

export const Route = createFileRoute("/_notes")({
	component: RouteComponent,
});

function RouteComponent() {
	return (
		<NotebookSidebar>
			<Outlet />
		</NotebookSidebar>
	);
}
