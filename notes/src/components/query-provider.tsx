import { QueryClientProvider } from "@tanstack/react-query";
import type { ProviderProps } from "@/lib/query-options";

export function QueryProvider({ queryClient, children }: ProviderProps) {
	return (
		<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
	);
}
