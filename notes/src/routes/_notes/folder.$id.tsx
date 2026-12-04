import { Text } from "@passui/react/text";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { artifactsQueryOptions } from "@/features/notebooks/notebook";

export const Route = createFileRoute("/_notes/folder/$id")({
	staticData: { list: true },
	loader: async ({ context, params }) => {
		const artifacts = await context.queryClient.ensureQueryData(
			artifactsQueryOptions,
		);
		if (!artifacts.some((artifact) => artifact.id === params.id)) {
			throw notFound();
		}
	},
	component: RouteComponent,
});

function RouteComponent() {
	return (
		<section className="grid h-full place-items-center">
			<Text as="p" size="body" tone="tertiary">
				Pick a note to read it.
			</Text>
		</section>
	);
}
