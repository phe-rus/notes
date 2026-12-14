import {
	queryOptions,
	useInfiniteQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useCallback } from "react";
import { invokeCommand } from "@/lib/platform";
import type { BookSource, CatalogItem, CatalogPage } from "./library";

export function useCatalogue(
	source: BookSource,
	query: string,
	enabled: boolean,
) {
	return useInfiniteQuery({
		queryKey: ["book-catalogue-pages", source.id, source.endpoint, query],
		initialPageParam: undefined as string | undefined,
		queryFn: ({ pageParam }) =>
			invokeCommand<CatalogPage>("books_search", {
				args: { sourceId: source.id, query, page: pageParam },
			}),
		getNextPageParam: (last, _pages, page) =>
			last.next && last.next !== page ? last.next : undefined,
		enabled: enabled && source.enabled && !!source.endpoint,
		staleTime: Number.POSITIVE_INFINITY,
		gcTime: Number.POSITIVE_INFINITY,
		retry: false,
		meta: { toastError: false },
	});
}

export const catalogueItemKey = (sourceId: string, remoteId: string) => [
	"book-catalogue-item",
	sourceId,
	remoteId,
	"metadata",
];

export const catalogueItemQueryOptions = (
	source: BookSource,
	item: CatalogItem,
) =>
	queryOptions({
		queryKey: catalogueItemKey(source.id, item.remoteId),
		queryFn: () =>
			invokeCommand<CatalogItem>("books_source_item", {
				args: { sourceId: source.id, item },
			}),
		staleTime: Number.POSITIVE_INFINITY,
		gcTime: Number.POSITIVE_INFINITY,
		retry: false,
		meta: { toastError: false },
	});

export function useRefreshCatalogue() {
	const client = useQueryClient();
	return () => client.invalidateQueries({ queryKey: ["book-catalogue-pages"] });
}

/** Navigate to details without acquiring a publication or opening an overlay. */
export function useOpenCatalogueBook() {
	const client = useQueryClient();
	const navigate = useNavigate();
	return useCallback(
		(source: BookSource, item: CatalogItem) => {
			client.setQueryData(
				["book-catalogue-preview", source.id, item.remoteId],
				item,
			);
			void navigate({
				to: "/books/book/$id",
				params: { id: item.remoteId },
				search: { source: source.id },
			});
		},
		[client, navigate],
	);
}
