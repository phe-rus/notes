import { queryOptions } from "@tanstack/react-query";
import { type Artifact, artifactsSchema } from "@/types";
import { invokeCommand } from "@/utils/invoke-command";

const browserDefaults: Artifact[] = [
	{ id: "all", name: "All notes", kind: "folder", parentId: null },
	{ id: "basics", name: "Basics", kind: "folder", parentId: null },
];

export const artifactsQueryOptions = queryOptions({
	queryKey: ["artifacts"],
	queryFn: async () =>
		artifactsSchema.parse(
			await invokeCommand("list_artifacts", { fallback: browserDefaults }),
		),
});
