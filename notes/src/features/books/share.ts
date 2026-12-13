import { invokeCommand } from "@/lib/platform";
import { getContext } from "@/lib/query-client";
import { toast } from "@/lib/toast";
import { type BookPermissions, publicationQueryOptions } from "./library";

/** Share only the source's canonical link, after a fresh native permission check. */
export async function shareBook(bookId: string, _title: string) {
	const entry = await getContext().query(publicationQueryOptions(bookId));
	if (!entry || entry.origin === "preview" || !entry.canonicalUrl) return;
	try {
		const permissions = await invokeCommand<BookPermissions>(
			"books_permissions",
			{ args: { id: bookId } },
		);
		if (!permissions.shareLink) return;
		await navigator.clipboard.writeText(entry.canonicalUrl);
		toast.success("Book link copied.");
	} catch {
		toast.error("The book link could not be copied.");
	}
}
