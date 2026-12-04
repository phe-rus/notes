import {
	useMutation,
	useQueryClient,
	useSuspenseQuery,
} from "@tanstack/react-query";
import { type Artifact, artifactSchema, type NewArtifact } from "@/types";
import { invokeCommand } from "@/utils/invoke-command";
import { artifactsQueryOptions } from "./get-artifacts";

export function useArtifacts() {
	const queryClient = useQueryClient();
	const { data: artifacts } = useSuspenseQuery(artifactsQueryOptions);

	const onSuccess = () =>
		queryClient.invalidateQueries({ queryKey: artifactsQueryOptions.queryKey });

	const create = useMutation({
		mutationFn: async (newArtifact: NewArtifact) =>
			artifactSchema.parse(
				await invokeCommand("create_artifact", { args: newArtifact }),
			),
		onSuccess,
	});

	const rename = useMutation({
		mutationFn: async ({ id, name }: Artifact) =>
			artifactSchema.parse(
				await invokeCommand("rename_artifact", { args: { id, name } }),
			),
		onSuccess,
	});

	const remove = useMutation({
		mutationFn: (id: string) =>
			invokeCommand<void>("delete_artifact", { args: { id } }),
		onSuccess,
	});

	const move = useMutation({
		mutationFn: async (args: {
			id: string;
			parentId: string | null;
			beforeId: string | null;
		}) => artifactSchema.parse(await invokeCommand("move_artifact", { args })),
		onSuccess,
	});

	return { artifacts, create, rename, remove, move };
}
