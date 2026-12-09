import { invoke, isTauri } from "@tauri-apps/api/core";

export type LinkPreview = {
	title: string;
	description: string;
	site: string;
	imageBlob: string | null;
	imageMime: string | null;
};

/**
 * What a page says about itself. This is the only place a note reaches out to a
 * website, and only when the person asks for a preview of that one link; the
 * desktop app does the fetching (no cookies, no account, public pages only).
 * Throws a short sentence for the person to read.
 */
export async function fetchLinkPreview(url: string): Promise<LinkPreview> {
	if (!isTauri()) throw new Error("Previews need the desktop app.");
	try {
		return await invoke<LinkPreview>("fetch_link_preview", { url });
	} catch (error) {
		const text =
			typeof error === "string"
				? error
				: ((error as { message?: string } | null)?.message ?? "");
		throw new Error(text || "A preview could not be loaded.");
	}
}
