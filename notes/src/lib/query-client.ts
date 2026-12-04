import { toast } from "@passui/react/toast";
import { QueryCache, QueryClient } from "@tanstack/react-query";
import type { PropsWithChildren } from "react";

let cachedClient: QueryClient | undefined;
export function queryContext() {
	return new QueryClient({
		defaultOptions: {
			queries: {
				staleTime: 60_000,
				gcTime: 5 * 60_000,
				retry: false,
				refetchOnWindowFocus: false,
				refetchOnReconnect: true,
			},
			mutations: {
				retry: false,
				gcTime: 0,
			},
		},
		queryCache: new QueryCache({
			onError: (error, query) => {
				if (error.name === "AbortError") return;
				if (query.meta?.toastError === false) return; // boundary-rendered errors
				toast.error("Request failed", {
					description: String(error),
					duration: 5000,
				});
			},
		}),
	});
}

export function getContext() {
	if (typeof window !== "undefined") {
		if (!cachedClient) cachedClient = queryContext();
		return cachedClient;
	}
	return queryContext();
}

export type ProviderProps = PropsWithChildren<{
	queryClient: QueryClient;
}>;
