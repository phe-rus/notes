import { createAtom } from "@tanstack/react-store";

const RECENT_LIMIT = 10;
const KEY = "notables:recent";

type Visit = { id: string; at: number };

/** What this device remembered from last time. Ids of notes since deleted are dropped when the list is built. */
function saved(): Visit[] {
	try {
		const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");

		return Array.isArray(parsed)
			? parsed
					.filter(
						(v): v is Visit =>
							typeof v?.id === "string" && typeof v?.at === "number",
					)
					.slice(0, RECENT_LIMIT)
			: [];
	} catch {
		return [];
	}
}

/** Notes opened lately, newest first. A store, because the URL is what opens a note and nothing else knows. */
export const recentAtom = createAtom<Visit[]>(saved());

/** Records that a note was opened, called by the note route when it is entered. */
export function visit(id: string) {
	const others = recentAtom.get().filter((v) => v.id !== id);
	const next = [{ id, at: Date.now() }, ...others].slice(0, RECENT_LIMIT);
	recentAtom.set(next);
	try {
		localStorage.setItem(KEY, JSON.stringify(next));
	} catch {
		// Storage is full or off: Recents lasts until the window closes.
	}
}
