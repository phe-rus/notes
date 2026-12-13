import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { Artifact, BookConfig } from "@/features/notebooks/notebook";
import { artifactsQueryOptions } from "@/features/notebooks/notebook";
import { blankBook, useSetBook } from "./book";
export function useBookDraft(folder: Artifact | null) {
	const client = useQueryClient();
	const save = useSetBook();
	const id = folder?.id ?? null;
	const [state, setState] = useState(() => ({
		id,
		book: folder?.book ?? blankBook(""),
	}));
	const book = state.id === id ? state.book : (folder?.book ?? blankBook(""));
	const pending = useRef<{ id: string; book: BookConfig } | null>(null);
	const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
	const live = useRef(folder);
	live.current = folder;
	const push = () => {
		clearTimeout(timer.current);
		const next = pending.current;
		pending.current = null;
		if (!next?.book.title.trim()) return;
		const fresh =
			client
				.getQueryData(artifactsQueryOptions.queryKey)
				?.find((item) => item.id === next.id)?.book ??
			(live.current?.id === next.id ? live.current.book : null);
		save.mutate({
			id: next.id,
			book: {
				...next.book,
				coverBlobId: fresh ? fresh.coverBlobId : next.book.coverBlobId,
				numbered: fresh?.numbered ?? next.book.numbered,
			},
		});
	};
	const pushRef = useRef(push);
	pushRef.current = push;
	const reset = useEffectEvent((id: string | null) =>
		setState({ id, book: folder?.book ?? blankBook("") }),
	);
	useEffect(() => {
		reset(id);
		return () => pushRef.current();
	}, [id]);
	return {
		book,
		saving: save.isPending,
		error: save.error,
		change(patch: Partial<BookConfig>) {
			if (!id) return;
			const next = {
				...(pending.current?.id === id ? pending.current.book : book),
				...patch,
			};
			pending.current = { id, book: next };
			setState({ id, book: next });
			clearTimeout(timer.current);
			timer.current = setTimeout(() => pushRef.current(), 700);
		},
	};
}
export type BookDraft = ReturnType<typeof useBookDraft>;
