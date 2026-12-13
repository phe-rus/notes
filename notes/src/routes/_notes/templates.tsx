import { createFileRoute } from "@tanstack/react-router";
import { artifactsQueryOptions } from "@/features/notebooks/notebook";
import { TemplatesPage } from "@/features/notebooks/template-picker";

export const Route = createFileRoute("/_notes/templates")({
	staticData: { title: "Templates", list: true },
	loader: ({ context }) =>
		context.queryClient.query({
			...artifactsQueryOptions,
			staleTime: "static",
		}),
	component: TemplatesPage,
});
