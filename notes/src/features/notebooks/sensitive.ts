import { createAtom } from "@tanstack/react-store";

/** Reveal lasts only while this note is open, never in saved preferences. */
export const revealedSensitiveNote = createAtom<string | null>(null);
