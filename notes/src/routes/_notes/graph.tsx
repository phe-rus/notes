import { createFileRoute } from "@tanstack/react-router";
import { ConnectionsGraph } from "@/features/notebooks/connections";
export const Route = createFileRoute("/_notes/graph")({
	staticData: { title: "Graph" },
	component: ConnectionsGraph,
});
