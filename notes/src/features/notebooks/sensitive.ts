import { createAtom, useSelector } from "@tanstack/react-store";

/** Reveal lasts only while this note is open, never in saved preferences. */
export const revealedSensitiveNote = createAtom<string | null>(null);

/** True while a sensitive note has not been revealed; every surface that shows its content asks this. */
export function useConcealed(note: { id: string; sensitive: boolean }) {
	const revealed = useSelector(revealedSensitiveNote);
	return note.sensitive && revealed !== note.id;
}

/** What a sensitive note is called in lists while its title is hidden: the day it changed tells them apart. */
export function hiddenTitle(updatedAt: number) {
	const day = new Date(updatedAt).toLocaleDateString("en-GB", {
		day: "numeric",
		month: "short",
	});

	return `Sensitive note, ${day}`;
}
