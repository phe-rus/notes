import { toast } from "@passui/react/toast";

/**
 * Where a shared link points: the web reader at notables.pherus.org, which
 * hands the book to the installed app when there is one (the app's identifier
 * is the same name). Override with `VITE_SHARE_ORIGIN` for a staging site.
 */
const ORIGIN: string =
	import.meta.env.VITE_SHARE_ORIGIN ?? "https://notables.pherus.org";

export const bookLink = (bookId: string) => `${ORIGIN}/b/${bookId}`;

/** Offers the system share sheet when there is one, else copies the link. */
export async function shareBook(bookId: string, title: string) {
	const url = bookLink(bookId);
	try {
		if (typeof navigator.share === "function") {
			await navigator.share({ title, url });
			return;
		}
		await navigator.clipboard.writeText(url);
		toast.success("Link copied", {
			description: "Anyone with it can open this book.",
		});
	} catch {
		// Closing the share sheet is not an error.
	}
}
