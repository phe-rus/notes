import { createAtom } from "@tanstack/react-store";

/** How the notes of a folder are laid out. */
export const View = {
	List: "list",
	Gallery: "gallery",
} as const;

export type View = (typeof View)[keyof typeof View];

/** The chosen layout. A store, because the list header sets it and the shell reads it. */
export const viewAtom = createAtom<View>(View.List);
