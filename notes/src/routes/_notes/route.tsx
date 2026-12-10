import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { NotebookSidebar } from "@/features/notebooks/notebook-sidebar";
import { cryptoStatusQueryOptions } from "@/features/security/status";
import { kidMayOpen, kidMode } from "@/features/settings/kid-mode";

export const Route = createFileRoute("/_notes")({
	// A locked notebook shows its lock screen; nothing else is read behind it.
	beforeLoad: async ({ context, location }) => {
		// A child stays on the friendly screens; the rest send them home.
		if (kidMode.get() && !kidMayOpen(location.pathname))
			throw redirect({ to: "/" });
		const status = await context.queryClient.fetchQuery(
			cryptoStatusQueryOptions,
		);
		if (status.state === "locked") throw redirect({ to: "/unlock" });
	},
	component: RouteComponent,
});

function RouteComponent() {
	return (
		<NotebookSidebar>
			<Outlet />
		</NotebookSidebar>
	);
}
