import { useCallback, useSyncExternalStore } from "react";

/**
 * Likes and comments on a chapter. They live on this device for now, per book, and are
 * shaped so they can move to an account later without the screens changing.
 */
export type Comment = {
	id: string;
	chapterId: string;
	text: string;
	at: number;
	liked: boolean;
};
type Social = { liked: string[]; comments: Comment[] };

const EMPTY: Social = { liked: [], comments: [] };
const listeners = new Set<() => void>();
const cache = new Map<string, { raw: string | null; value: Social }>();
const key = (bookId: string) => `notables:chapter-social:${bookId}`;

function read(bookId: string): Social {
	const raw = localStorage.getItem(key(bookId));
	const hit = cache.get(bookId);
	if (hit && hit.raw === raw) return hit.value;
	let value = EMPTY;
	try {
		if (raw) {
			const parsed = JSON.parse(raw) as Partial<Social>;
			value = {
				liked: Array.isArray(parsed.liked) ? parsed.liked : [],
				comments: Array.isArray(parsed.comments) ? parsed.comments : [],
			};
		}
	} catch {
		value = EMPTY;
	}
	cache.set(bookId, { raw, value });
	return value;
}

function write(bookId: string, next: Social) {
	localStorage.setItem(key(bookId), JSON.stringify(next));
	for (const listener of listeners) listener();
}

export function useChapterSocial(bookId: string, chapterId: string) {
	const social = useSyncExternalStore(
		(listener) => {
			listeners.add(listener);
			return () => listeners.delete(listener);
		},
		() => read(bookId),
	);
	const liked = social.liked.includes(chapterId);
	const comments = social.comments
		.filter((c) => c.chapterId === chapterId)
		.sort((a, b) => b.at - a.at);
	const toggleLike = useCallback(() => {
		const now = read(bookId);
		write(bookId, {
			...now,
			liked: now.liked.includes(chapterId)
				? now.liked.filter((id) => id !== chapterId)
				: [...now.liked, chapterId],
		});
	}, [bookId, chapterId]);
	const add = useCallback(
		(text: string, tagged?: string) => {
			const now = read(bookId);
			write(bookId, {
				...now,
				comments: [
					...now.comments,
					{
						id: crypto.randomUUID(),
						chapterId: tagged ?? chapterId,
						text,
						at: Date.now(),
						liked: false,
					},
				],
			});
		},
		[bookId, chapterId],
	);
	const likeComment = useCallback(
		(id: string) => {
			const now = read(bookId);
			write(bookId, {
				...now,
				comments: now.comments.map((c) =>
					c.id === id ? { ...c, liked: !c.liked } : c,
				),
			});
		},
		[bookId],
	);
	const remove = useCallback(
		(id: string) => {
			const now = read(bookId);
			write(bookId, {
				...now,
				comments: now.comments.filter((c) => c.id !== id),
			});
		},
		[bookId],
	);
	const book = social.comments.slice().sort((a, b) => b.at - a.at);
	return { liked, comments, book, toggleLike, add, likeComment, remove };
}
