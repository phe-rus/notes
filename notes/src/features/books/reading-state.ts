import {
	queryOptions,
	useQuery,
	useQueryClient,
	useSuspenseQuery,
} from "@tanstack/react-query";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { useCallback, useEffect, useRef } from "react";
import { z } from "zod";
import { messageOf } from "@/features/security/status";
import { invokeCommand, isDesktopApp } from "@/lib/platform";
import { toast } from "@/lib/toast";

/** Where the person stopped, kept sealed in the notebook, one record per book (spec 0009, AC-5). */
export const readingStateSchema = z
	.object({
		position: z
			.object({
				chapterId: z.string(),
				block: z.number(),
				ratio: z.number(),
			})
			.nullable()
			.default(null),
		finished: z.array(z.string()).default([]),
		/** Liked books sit on the Saved shelf. */
		liked: z.boolean().default(false),
		updatedAt: z.number().default(0),
	})
	.passthrough();
export type ReadingState = z.infer<typeof readingStateSchema>;

const key = (bookId: string) => ["reading", bookId];
const writes = new Map<string, Promise<void>>();

export const readingStateQueryOptions = (bookId: string) =>
	queryOptions({
		queryKey: key(bookId),
		queryFn: async () =>
			readingStateSchema.parse(
				(await invokeCommand<unknown>("reading_state_get", {
					args: { bookId },
					fallback: null,
				})) ?? {},
			),
		staleTime: Number.POSITIVE_INFINITY,
		gcTime: Number.POSITIVE_INFINITY,
	});

export function useReadingState(bookId: string) {
	const client = useQueryClient();
	const query = useSuspenseQuery(readingStateQueryOptions(bookId));
	const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
	const pending = useRef<ReadingState | null>(null);

	const flush = useCallback((): Promise<void> => {
		clearTimeout(timer.current);
		const next = pending.current;
		pending.current = null;
		const previous = writes.get(bookId) ?? Promise.resolve();
		if (!next) return previous;
		const write = previous
			.catch(() => {})
			.then(async () => {
				await invokeCommand("reading_state_put", {
					args: { bookId, value: next },
				});
			});
		writes.set(bookId, write);
		return write.catch((error) => {
			toast.error("Reading position could not be saved", {
				description: messageOf(error),
			});
			throw error;
		});
	}, [bookId]);

	useEffect(
		() => () => {
			void flush().catch(() => {});
		},
		[flush],
	);

	/** Merges a change in now and writes it a moment later, so turning pages stays smooth. */
	const save = useCallback(
		(patch: Partial<ReadingState>) => {
			const current =
				pending.current ??
				client.getQueryData<ReadingState>(key(bookId)) ??
				readingStateSchema.parse({});
			const next = { ...current, ...patch, updatedAt: Date.now() };
			pending.current = next;
			client.setQueryData(key(bookId), next);
			clearTimeout(timer.current);
			timer.current = setTimeout(() => {
				void flush().catch(() => {});
			}, 600);
		},
		[bookId, client, flush],
	);

	return { state: query.data, loading: query.isPending, save, flush };
}

/** The saved state of one book, for lists that only show it. */
export function useReadingValue(bookId: string) {
	return useQuery(readingStateQueryOptions(bookId)).data;
}

/** Finish the last position write before a native close; backgrounding also flushes it. */
export function useReaderPersistence(flush: () => Promise<void>) {
	useEffect(() => {
		const background = () => {
			if (document.visibilityState === "hidden") void flush().catch(() => {});
		};
		window.addEventListener("pagehide", background);
		document.addEventListener("visibilitychange", background);
		let active = true;
		let closing = false;
		const windowHandle = isDesktopApp() ? getCurrentWindow() : null;
		const off = windowHandle?.onCloseRequested(async (event) => {
			if (closing) return;
			event.preventDefault();
			try {
				await flush();
				closing = true;
				await windowHandle.close();
			} catch {
				/* Keep the book open when its last position could not be saved. */
			}
		});
		void off?.then((unlisten) => {
			if (!active) unlisten();
		});
		return () => {
			active = false;
			window.removeEventListener("pagehide", background);
			document.removeEventListener("visibilitychange", background);
			void off?.then((unlisten) => unlisten());
		};
	}, [flush]);
}
