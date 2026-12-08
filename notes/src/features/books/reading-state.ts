import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef } from "react";
import { z } from "zod";
import { invokeCommand } from "@/lib/platform";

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

export function useReadingState(bookId: string) {
	const client = useQueryClient();
	const query = useQuery({
		queryKey: key(bookId),
		queryFn: async () =>
			readingStateSchema.parse(
				(await invokeCommand<unknown>("reading_state_get", {
					args: { bookId },
					fallback: null,
				})) ?? {},
			),
		staleTime: Number.POSITIVE_INFINITY,
	});
	const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
	const pending = useRef<ReadingState | null>(null);

	const flush = useCallback(() => {
		clearTimeout(timer.current);
		const next = pending.current;
		pending.current = null;
		if (next)
			void invokeCommand("reading_state_put", {
				args: { bookId, value: next },
				fallback: undefined,
			}).catch(() => {});
	}, [bookId]);

	useEffect(() => flush, [flush]);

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
			timer.current = setTimeout(flush, 600);
		},
		[bookId, client, flush],
	);

	return { state: query.data, loading: query.isPending, save };
}

/** The saved state of one book, for lists that only show it. */
export function useReadingValue(bookId: string) {
	return useQuery({
		queryKey: key(bookId),
		queryFn: async () =>
			readingStateSchema.parse(
				(await invokeCommand<unknown>("reading_state_get", {
					args: { bookId },
					fallback: null,
				})) ?? {},
			),
		staleTime: Number.POSITIVE_INFINITY,
	}).data;
}
