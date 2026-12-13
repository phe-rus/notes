import type { QueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { getContext } from "@/lib/query-client";
import { artifactBodyQueryOptions, artifactsQueryOptions } from "./notebook";
import { visit } from "./recent";
import { revealedSensitiveNote } from "./sensitive";

export const itemSearchSchema = z.object({
	book: z.literal(true).optional().catch(undefined),
});

/** Item URLs are independent of whether the artifact is a folder or a note. */
export function itemIdOf(path: string) {
	const pathname = path.split(/[?#]/, 1)[0];
	const encoded = pathname.match(/^\/([^/]+)\/?$/)?.[1];
	if (!encoded) return null;
	try {
		return decodeURIComponent(encoded);
	} catch {
		return null;
	}
}

/** Motion follows the artifact kind rather than a URL prefix. */
export function isNotePath(path: string) {
	const id = itemIdOf(path);
	return (
		!!id &&
		getContext()
			.getQueryData(artifactsQueryOptions.queryKey)
			?.some((item) => item.id === id && item.kind === "file") === true
	);
}

/** Collections need metadata; an ordinary note also loads its own body. */
export async function loadNotebookItem(client: QueryClient, id: string) {
	const items = await client.query({
		...artifactsQueryOptions,
		staleTime: "static",
	});
	const item = items.find((item) => item.id === id);
	if (item?.kind === "file" && !item.sensitive)
		await client.query({
			...artifactBodyQueryOptions(id),
			staleTime: "static",
		});
	return item;
}

/** Pointer prefetch must never read a sensitive note before Reveal. */
export function warmNotebookItem(client: QueryClient, id: string) {
	const item = client
		.getQueryData(artifactsQueryOptions.queryKey)
		?.find((item) => item.id === id);
	if (item?.kind === "file" && !item.sensitive)
		return client.query(artifactBodyQueryOptions(id)).catch(() => undefined);
}

/** Only notes join Recents; Reveal never carries over to a different item. */
export function enterNotebookItem(client: QueryClient, id: string) {
	if (revealedSensitiveNote.get() !== id) clearNotebookReveal();
	const item = client
		.getQueryData(artifactsQueryOptions.queryKey)
		?.find((item) => item.id === id);
	if (item?.kind === "file") visit(id);
}

export function clearNotebookReveal() {
	revealedSensitiveNote.set(null);
}
