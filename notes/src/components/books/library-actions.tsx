import { DownloadIcon } from "@passui/icons/download";
import { Button } from "@passui/react/button";
import {
	type BookImportResult,
	useCancelBookImport,
	useLibraryMutation,
} from "@/features/books/library";
import { messageOf } from "@/features/security/status";
import { toast } from "@/lib/toast";

/** Reuses the Library's existing action, without creating a Notes manuscript. */
export function LibraryActions() {
	const importing = useLibraryMutation<BookImportResult>("books_import");
	const cancelling = useCancelBookImport();
	const start = () => {
		cancelling.reset();
		void importing
			.mutateAsync({})
			.then((result) => {
				if (result.cancelled)
					toast.info("Import cancelled. No books were added.");
				else
					toast.success(
						[
							result.added
								? `${result.added} ${result.added === 1 ? "book" : "books"} added.`
								: "No new books added.",
							result.existing
								? `${result.existing} already in your library.`
								: "",
						]
							.filter(Boolean)
							.join(" "),
					);
			})
			.catch(() => {});
	};
	return (
		<div className="contents">
			<div className="flex items-center gap-2">
				<Button
					size="sm"
					variant="secondary"
					className="max-md:min-h-10!"
					disabled={importing.isPending}
					onClick={start}
					title="Import EPUB, PDF, UTF-8 text or Markdown. Up to ten files. PDF up to 100 MB, other books up to 300 MB each."
				>
					<DownloadIcon className="size-4" />
					{importing.isPending ? "Importing…" : "Import books"}
				</Button>
				{importing.isPending && (
					<Button
						size="sm"
						variant="ghost"
						disabled={cancelling.isPending || cancelling.isSuccess}
						onClick={() => cancelling.mutate()}
					>
						{cancelling.isPending || cancelling.isSuccess
							? "Cancelling…"
							: "Cancel"}
					</Button>
				)}
			</div>
			{importing.isError && (
				<p
					role="alert"
					className="col-span-2 m-0 min-w-0 text-footnote text-destructive md:basis-full"
				>
					{messageOf(importing.error)}
				</p>
			)}
			{cancelling.isError && (
				<p
					role="alert"
					className="col-span-2 m-0 min-w-0 text-footnote text-destructive md:basis-full"
				>
					{messageOf(cancelling.error)}
				</p>
			)}
		</div>
	);
}
