import { EditIcon } from "@passui/icons/edit";
import { Button } from "@passui/react/button";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
	type Artifact,
	artifactSchema,
	refreshNotebook,
} from "@/features/notebooks/notebook";
import { invokeCommand } from "@/lib/platform";
import { BookSetup } from "./book-setup";

/** Starts a book: a new folder, with the book details open so it can be named. */
export function NewBook() {
	const client = useQueryClient();
	const [folder, setFolder] = useState<Artifact | null>(null);
	const create = useMutation({
		mutationFn: async () =>
			artifactSchema.parse(
				await invokeCommand("create_artifact", {
					args: { name: "Untitled book", kind: "folder", parentId: null },
				}),
			),
		onSuccess: async (made) => {
			await refreshNotebook(client);
			setFolder(made);
		},
	});

	return (
		<>
			<Button
				size="sm"
				variant="secondary"
				disabled={create.isPending}
				onClick={() => create.mutate()}
			>
				<EditIcon className="size-4" />
				New book
			</Button>
			{folder && <BookSetup folder={folder} onClose={() => setFolder(null)} />}
		</>
	);
}
