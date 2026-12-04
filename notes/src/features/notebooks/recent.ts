import { createAtom } from "@tanstack/react-store";

const RECENT_LIMIT = 5;

type Visit = { id: string; at: number };

/** Notes opened lately, newest first. A store, because the URL is what opens a note and nothing else knows. */
export const recentAtom = createAtom<Visit[]>([]);

/** Records that a note was opened, called by the note route when it is entered. */
export function visit(id: string) {
	const others = recentAtom.get().filter((v) => v.id !== id);
	recentAtom.set([{ id, at: Date.now() }, ...others].slice(0, RECENT_LIMIT));
}
