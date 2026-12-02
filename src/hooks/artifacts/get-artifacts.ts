import { queryOptions } from "@tanstack/react-query";
import { artifactsSchema } from "@/types";
import { invokeCommand } from "@/utils/invoke-command";

export const artifactsQueryOptions = queryOptions({
	queryKey: ["artifacts"],
	queryFn: async () =>
		artifactsSchema.parse(await invokeCommand("list_artifacts")),
});
