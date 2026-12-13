import type { LibraryEntry } from "./library";

/** A removed/stale chapter link never strands the reader on an empty page. */
export function readerChapterId(
	entry: LibraryEntry | null,
	requested?: string,
	saved?: string,
) {
	return [requested, saved, entry?.chapters[0]?.id].find(
		(id) => id && entry?.chapters.some((chapter) => chapter.id === id),
	);
}
