import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_notes/")({
	component: RouteComponent,
});

function RouteComponent() {
	return (
		<section className="px-4 py-2">
			<p className="text-body text-label-secondary">
				Open a note, or make a new one.
			</p>
		</section>
	);
}
