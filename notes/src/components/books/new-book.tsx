import { EditIcon } from "@passui/icons/edit";
import { Button } from "@passui/react/button";
import { SidebarMenuButton } from "@passui/react/sidebar";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { BookSetup } from "@/components/books/book-setup";
import {
	type Artifact,
	artifactSchema,
	refreshNotebook,
} from "@/features/notebooks/notebook";
import { invokeCommand } from "@/lib/platform";

/** Starts a book: a new folder, with the book details open so it can be named. */
export function NewBook({ row }: { row?: boolean }) {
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
			{row ? (
				<SidebarMenuButton
					className="text-start"
					size="sm"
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
			) : (
				<Button
					size="sm"
					variant="secondary"
					disabled={create.isPending}
					onClick={() => create.mutate()}
				>
					<EditIcon className="size-4" />
					New book
				</Button>
			)}
			{folder && <BookSetup folder={folder} onClose={() => setFolder(null)} />}
		</>
	);
}
