import { useMutation, useQueries, useQueryClient } from "@tanstack/react-query";
import { messageOf } from "@/features/security/status";
import { invokeCommand } from "@/lib/platform";
import { toast } from "@/lib/toast";
import type { LibraryEntry } from "./library";
import {
	type ReadingState,
	readingStateQueryOptions,
	readingStateSchema,
} from "./reading-state";

export type PublicationShelf = {
	entry: LibraryEntry;
	at: number;
	percent: number;
	finished: boolean;
	liked: boolean;
	chapter: string | null;
};

/** Reading state stays keyed by the publication ID, never a title or note ID. */
export function usePublicationShelves(
	entries: LibraryEntry[],
): PublicationShelf[] {
	const states = useQueries({
		queries: entries.map((entry) => readingStateQueryOptions(entry.id)),
	});
	return entries.map((entry, i) => {
		const state = states[i].data ?? readingStateSchema.parse({});
		const { current, completed, finished, percent } = publicationProgress(
			entry,
			state,
		);
		return {
			entry,
			at: current || completed.length ? state.updatedAt : 0,
			percent,
			finished,
			liked: state.liked,
			chapter: current?.title ?? null,
		};
	});
}

/** Shelf changes are acknowledged by native storage before the cache changes. */
export function usePublicationShelfMutation(id: string) {
	const client = useQueryClient();
	const change = useMutation({
		mutationFn: async (patch: Partial<ReadingState>) => {
			const options = readingStateQueryOptions(id);
			const state = await client.query(options);
			const next = { ...state, ...patch, updatedAt: Date.now() };
			await invokeCommand("reading_state_put", {
				args: { bookId: id, value: next },
			});
			client.setQueryData(options.queryKey, next);
		},
		onError: (error) => toast.error(messageOf(error)),
	});
	return change;
}

/** The reader footer and Library use the same completed/current word weights. */
export function publicationProgress(entry: LibraryEntry, state: ReadingState) {
	const position = state.position;
	const current = entry.chapters.find((c) => c.id === position?.chapterId);
	const completed = entry.chapters.filter((c) => state.finished.includes(c.id));
	const finished =
		entry.chapters.length > 0 && completed.length === entry.chapters.length;
	const weight = (chapter: LibraryEntry["chapters"][number]) =>
		Math.max(1, chapter.words);
	const total = entry.chapters.reduce((sum, c) => sum + weight(c), 0);
	if (entry.format === "pdf") {
		const index = entry.chapters.findIndex((c) => c.id === current?.id);
		const read = finished
			? total
			: Math.max(0, index) + Math.min(1, Math.max(0, position?.ratio ?? 0));
		const percent = finished
			? 100
			: total
				? Math.min(99, Math.round((read / total) * 100))
				: 0;
		return { current, completed, finished, read, total, percent };
	}
	const read = entry.chapters.reduce(
		(sum, c) =>
			sum +
			weight(c) *
				(state.finished.includes(c.id)
					? 1
					: c.id === current?.id
						? Math.min(1, Math.max(0, position?.ratio ?? 0))
						: 0),
		0,
	);
	const percent = finished
		? 100
		: total
			? Math.min(99, Math.round((read / total) * 100))
			: 0;
	return { current, completed, finished, read, total, percent };
}

export type PublicationRecommendation = {
	item: PublicationShelf;
	reason: string;
};

/** Local library picks only; these do not claim to be a connected catalogue feed. */
export function recommendPublications(
	all: PublicationShelf[],
	limit = 2,
): PublicationRecommendation[] {
	const last = all.filter((book) => book.at > 0).sort((a, b) => b.at - a.at)[0];
	const tags = new Set(last?.entry.collections ?? []);
	const fresh = all
		.filter((book) => book.at === 0)
		.map((item) => ({
			item,
			shared: item.entry.collections.filter((tag) => tags.has(tag)).length,
		}))
		.sort(
			(a, b) =>
				b.shared - a.shared || b.item.entry.addedAt - a.item.entry.addedAt,
		);
	const picks = fresh.map(({ item, shared }) => ({
		item,
		reason:
			shared && last
				? `Because you read ${last.entry.title}`
				: "New on your shelf",
	}));
	const used = new Set(picks.map((pick) => pick.item.entry.id));
	return [
		...picks,
		...all
			.filter((book) => !used.has(book.entry.id) && !book.finished)
			.sort((a, b) => a.percent - b.percent || b.at - a.at)
			.map((item) => ({ item, reason: "From your library" })),
	].slice(0, limit);
}
