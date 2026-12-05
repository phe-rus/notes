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

/** What a failed security command says: its code and a plain sentence. */
export const commandErrorSchema = z.object({
	code: z.string(),
	message: z.string(),
});

export function messageOf(error: unknown) {
	const parsed = commandErrorSchema.safeParse(error);

	return parsed.success ? parsed.data.message : "Something went wrong.";
}

/** Opens a locked notebook with typed recovery words (five, or the 24 word phrase). */
export async function restoreWithPhrase(phrase: string) {
	return cryptoStatusSchema.parse(
		await invokeCommand("restore_with_phrase", { args: { phrase } }),
	);
}

/**
 * New five word recovery words, shown once (the old ones stop working), or with
 * `advanced` the 24 word phrase, which changes nothing.
 */
export function revealRecoveryWords(advanced: boolean) {
	return invokeCommand<string[]>("reveal_recovery_words", {
		args: { advanced },
	});
}

export const recoveryWordsQueryOptions = queryOptions({
	queryKey: ["recovery-words"],
	queryFn: () =>
		invokeCommand<boolean>("has_recovery_words", { fallback: false }),
});
