import { toast } from "@passui/react/toast";

/**
 * Where a shared link points. It is the web reader, which opens the app instead
 * when it is installed. Until that site exists the origin is a reserved name
 * that cannot resolve, so a link made now is a placeholder; set
 * `VITE_SHARE_ORIGIN` to the real address when hosting is ready.
 */
const ORIGIN: string =
	import.meta.env.VITE_SHARE_ORIGIN ?? "https://notables.example";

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
