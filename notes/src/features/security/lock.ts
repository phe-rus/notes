import { queryOptions } from "@tanstack/react-query";
import { invokeCommand } from "@/lib/platform";

export type LockKind = "passcode" | "password";

/** Which lock this device has, if any. */
export const lockStateQuery = queryOptions({
	queryKey: ["lock-state"],
	queryFn: () => invokeCommand<{ kind: LockKind | null }>("lock_state"),
});

export type Attempt = { ok: boolean; wait: number };

export const checkLock = (secret: string) =>
	invokeCommand<Attempt>("check_lock", { args: { secret } });

export const setLock = (args: {
	kind: LockKind;
	secret: string;
	current?: string;
}) => invokeCommand<void>("set_lock", { args });

export const clearLock = (secret: string) =>
	invokeCommand<void>("clear_lock", { args: { secret } });

/**
 * Face ID or a fingerprint, where the device has one. Desktop builds do not yet, so this is
 * null there and the unlock screen shows only the passcode or password. A phone build fills it
 * in with the platform's biometric prompt, which returns true when the person is recognised.
 */
export function biometric(): {
	kind: "face" | "fingerprint";
	prompt: () => Promise<boolean>;
} | null {
	return null;
}
