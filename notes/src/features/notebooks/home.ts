import { createAtom } from "@tanstack/react-store";
import { useState } from "react";
import { z } from "zod";
import { sideAtom } from "./side";

let launched = false;
const SHORTCUT_KEY = "notables:home-shortcut";

/** A destination survives changes to carousel order or available shortcuts. */
export function readHomeShortcut() {
	try {
		return localStorage.getItem(SHORTCUT_KEY) ?? "";
	} catch {
		return "";
	}
}

export function rememberHomeShortcut(destination: string) {
	try {
		localStorage.setItem(SHORTCUT_KEY, destination);
	} catch {
		/* Keep scrolling usable without storage. */
	}
}

export const homeSearchSchema = z.object({
	view: z.literal("all").optional().catch(undefined),
});
export const homeDraft = createAtom({ naming: false, folderName: "" });

export function updateHomeDraft(
	changes: Partial<ReturnType<typeof homeDraft.get>>,
) {
	homeDraft.set((state) => ({ ...state, ...changes }));
}
export function resetHomeDraft() {
	homeDraft.set({ naming: false, folderName: "" });
}

/** Explicit All notes links do not switch to the remembered Books side. */
export function shouldOpenBooks(allNotes: boolean) {
	if (allNotes) return false;
	const first = !launched;
	launched = true;
	return first && sideAtom.get() === "books";
}

export function useFolded(
	id: string,
	fallback = true,
): [boolean, (open: boolean) => void] {
	const key = `notables:fold:${id}`;
	const [open, setOpen] = useState(() => {
		const saved = localStorage.getItem(key);

		return saved === null ? fallback : saved === "open";
	});

	return [
		open,
		(next) => {
			setOpen(next);
			localStorage.setItem(key, next ? "open" : "folded");
		},
	];
}
