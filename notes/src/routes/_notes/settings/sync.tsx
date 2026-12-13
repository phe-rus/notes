import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/_notes/settings/sync")({
	staticData: { title: "Sync" },
	component: RouteComponent,
});
function RouteComponent() {
	return (
		<Empty>
			<EmptyHeader>
				<EmptyTitle>Your notebook stays on this device</EmptyTitle>
				<EmptyDescription>
					Sync between your devices comes with an account. Until then nothing
					leaves this device, and your notebook is a plain folder you can copy
					or back up yourself.
				</EmptyDescription>
			</EmptyHeader>
		</Empty>
	);
}
