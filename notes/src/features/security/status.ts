import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { invokeCommand } from "@/lib/platform";

export const lockReasonSchema = z.enum([
	"keychain_unavailable",
	"no_key",
	"wrong_key",
	"notebook_missing",
	"header_damaged",
	"unreadable",
]);

/** Whether the notebook is open, and if not, why. Never carries a key. */
export const cryptoStatusSchema = z.discriminatedUnion("state", [
	z.object({ state: z.literal("unlocked") }),
	z.object({ state: z.literal("locked"), lockReason: lockReasonSchema }),
]);

export type CryptoStatus = z.infer<typeof cryptoStatusSchema>;
export type LockReason = z.infer<typeof lockReasonSchema>;

const UNLOCKED: CryptoStatus = { state: "unlocked" };

/** A browser tab has no notebook to lock, so it counts as open. */
export const cryptoStatusQueryOptions = queryOptions({
	queryKey: ["crypto-status"],
	staleTime: 0,
	queryFn: async () =>
		cryptoStatusSchema.parse(
			await invokeCommand("crypto_status", { fallback: UNLOCKED }),
		),
});

export async function retryKeychain() {
	return cryptoStatusSchema.parse(
		await invokeCommand("retry_keychain", { fallback: UNLOCKED }),
	);
}
