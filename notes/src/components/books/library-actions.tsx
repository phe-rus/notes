import { Button } from "@passui/react/button";
import { Link } from "@tanstack/react-router";
import { useLibraryMutation } from "@/features/books/library";
import { messageOf } from "@/features/security/status";
export function LibraryActions() {
	const importing = useLibraryMutation("books_import");
	return (
		<div className="flex flex-wrap items-center gap-2">
			<Button
				size="sm"
				variant="secondary"
				disabled={importing.isPending}
				onClick={() => importing.mutate({})}
			>
				{importing.isPending ? "Importing…" : "Import books"}
			</Button>
			<Link
				to="/books/sources"
				className="rounded-full bg-fill px-3 py-1.5 text-footnote text-label no-underline"
			>
				Sources
			</Link>
			{importing.isError && (
				<p role="alert" className="w-full text-footnote text-destructive">
					{messageOf(importing.error)}
				</p>
			)}
			{importing.isSuccess && (
				<p role="status" className="w-full text-footnote text-label-secondary">
					Import finished. Your books stay in your private library.
				</p>
			)}
		</div>
	);
}
