import { useSyncExternalStore } from "react";
import { z } from "zod";

/** How the reader looks on this device. One setting for every book; it is not synced (spec 0009, AC-4). */
export const readerLookSchema = z.object({
	font: z.enum(["serif", "sans"]).default("serif"),
	size: z.number().min(14).max(30).default(19),
	spacing: z.number().min(1.3).max(2.2).default(1.65),
	theme: z.enum(["paper", "white", "night"]).default("paper"),
	mode: z.enum(["flip", "scroll"]).default("flip"),
});
export type ReaderLook = z.infer<typeof readerLookSchema>;

const KEY = "notables:reader-look";
const listeners = new Set<() => void>();
let cache: ReaderLook | null = null;

function read(): ReaderLook {
	if (cache) return cache;
	let raw: unknown = {};
	try {
		raw = JSON.parse(localStorage.getItem(KEY) ?? "{}");
	} catch {}
	const parsed = readerLookSchema.safeParse(raw);
	cache = parsed.success ? parsed.data : readerLookSchema.parse({});
	return cache;
}

export function setReaderLook(patch: Partial<ReaderLook>) {
	cache = readerLookSchema.parse({ ...read(), ...patch });
	try {
		localStorage.setItem(KEY, JSON.stringify(cache));
	} catch {}
	for (const listener of listeners) listener();
}

export function useReaderLook(): ReaderLook {
	return useSyncExternalStore(
		(cb) => {
			listeners.add(cb);
			return () => listeners.delete(cb);
		},
		read,
		read,
	);
}
