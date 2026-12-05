import { createAtom } from "@tanstack/react-store";

/** Counts the times notes were changed from outside the app (an edited .md file), so an open page reloads. */
export const externalEdits = createAtom(0);
