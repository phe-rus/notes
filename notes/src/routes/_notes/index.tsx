import { Text } from "@passui/react/text";
import { createFileRoute } from "@tanstack/react-router";
import { artifactsQueryOptions } from "@/features/notebooks/notebook";

export const Route = createFileRoute("/_notes/")({
	staticData: { title: "All notes", list: true },
	loader: ({ context }) =>
		context.queryClient.ensureQueryData(artifactsQueryOptions),
	component: RouteComponent,
});

function RouteComponent() {
	return (
		<section className="grid h-full place-items-center">
			<Text as="p" size="body" tone="tertiary">
				Pick a note to read it, or press New note.
			</Text>
		</section>
	);
}
