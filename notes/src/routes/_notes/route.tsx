import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { NotebookSidebar } from "@/features/notebooks/notebook-sidebar";
import { onboarded } from "@/features/onboarding/onboarding";
import { cryptoStatusQueryOptions } from "@/features/security/status";
import { kidMayOpen, kidMode } from "@/features/settings/kid-mode";

export const Route = createFileRoute("/_notes")({
	// A locked notebook shows its lock screen; nothing else is read behind it.
	beforeLoad: async ({ context, location, navigate }) => {
		// A child stays on the friendly screens; the rest send them home.
		if (kidMode.get() && !kidMayOpen(location.pathname))
			throw redirect({ to: "/" });
		// Once known to be open, a page opens at once and the check runs behind it: waiting for it on
		// every tap would hold each screen back by a round trip to the notebook.
		const known = context.queryClient.getQueryData(
			cryptoStatusQueryOptions.queryKey,
		);
		if (known?.state === "unlocked") {
			if (!onboarded() && !kidMode.get()) throw redirect({ to: "/welcome" });
			void context.queryClient
				.fetchQuery(cryptoStatusQueryOptions)
				.then((status) => {
					if (status.state === "locked") void navigate({ to: "/unlock" });
				});
			return;
		}
		const status = await context.queryClient.fetchQuery(
			cryptoStatusQueryOptions,
		);
		if (status.state === "locked") throw redirect({ to: "/unlock" });
		if (!onboarded() && !kidMode.get()) throw redirect({ to: "/welcome" });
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
