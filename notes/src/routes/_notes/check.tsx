import { createFileRoute } from "@tanstack/react-router";
import { PaperCheck } from "@/features/notebooks/paper-check";

export const Route = createFileRoute("/_notes/check")({
	staticData: { title: "Check a document" },
	component: () => (
		<div className="mx-auto w-full max-w-xl">
			<PaperCheck />
		</div>
	),
});
