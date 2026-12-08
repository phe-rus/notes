import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@passui/react/alert-dialog";
import type { Notebook } from "@/features/notebooks/notebook-state";

type Props = { notebook: Notebook };

/** Deletion keeps a recoverable copy in Recently deleted. */
export function NotebookDeleteDialog({ notebook }: Props) {
	const { deleting } = notebook;

	return (
		<AlertDialog
			open={deleting !== null}
			onOpenChange={({ open }) => open || notebook.cancelDelete()}
		>
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>Delete “{deleting?.name}”?</AlertDialogTitle>
					<AlertDialogDescription>
						{deleting?.kind === "folder"
							? "This moves the folder and everything inside it to Recently deleted. You can restore them there."
							: "You can restore this note from Recently deleted."}
					</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter>
					<AlertDialogCancel>Cancel</AlertDialogCancel>
					<AlertDialogAction onClick={notebook.confirmDelete}>
						Delete
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
