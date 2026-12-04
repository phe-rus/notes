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

/** Asks before a note or folder is deleted, because that cannot be undone. */
export function NotebookDeleteDialog({ notebook }: Props) {
	const { deleting, countOf } = notebook;

	return (
		<AlertDialog
			open={deleting !== null}
			onOpenChange={({ open }) => open || notebook.cancelDelete()}
		>
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>Delete “{deleting?.name}”?</AlertDialogTitle>
					<AlertDialogDescription>
						{deleting && countOf(deleting) > 0
							? "This also deletes everything inside it. It can't be undone."
							: "It can't be undone."}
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
