import { EditIcon } from "@passui/icons/edit";
import { SidebarMenuButton } from "@passui/react/sidebar";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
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
	const navigate = useNavigate();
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
			<SidebarMenuButton
				size="sm"
				className="text-start"
				icon={<EditIcon className="size-4" />}
				render={
					<button
						type="button"
						disabled={create.isPending}
						onClick={() => create.mutate()}
					/>
				}
			>
				New book
			</SidebarMenuButton>
			{folder && (
				<BookSetup
					folder={folder}
					onClose={() => {
						setFolder(null);
						void navigate({ to: "/books/library" });
					}}
				/>
			)}
		</>
	);
}
