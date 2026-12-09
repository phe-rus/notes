import { createFileRoute } from "@tanstack/react-router";
import { artifactsQueryOptions } from "@/features/notebooks/notebook";
import { UpcomingPage } from "@/features/notebooks/upcoming-page";

export const Route = createFileRoute("/_notes/upcoming")({
	staticData: { title: "Calendar" },
	loader: ({ context }) =>
		context.queryClient.ensureQueryData(artifactsQueryOptions),
	component: UpcomingPage,
});
