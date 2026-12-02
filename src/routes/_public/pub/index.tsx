import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_public/pub/")({
	component: RouteComponent,
});

function RouteComponent() {
	return <div>Hello "/_publication/pub/"!</div>;
}
