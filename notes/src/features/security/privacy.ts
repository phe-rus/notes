import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { invokeCommand } from "@/lib/platform";

export const notebookPrivateQuery = queryOptions({
	queryKey: ["notebook-private"],
	queryFn: async () =>
		z.boolean().parse(await invokeCommand("notebook_private")),
});

export function setNotebookPrivate(value: boolean) {
	return invokeCommand<void>("set_notebook_private", {
		args: { private: value },
	});
}
