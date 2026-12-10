import { Dialog, DialogContent, DialogTitle } from "@passui/react/dialog";
import { useQuery } from "@tanstack/react-query";
import { type ReactNode, useCallback, useRef, useState } from "react";
import { checkLock, lockStateQuery } from "./lock";
import { UnlockPad } from "./unlock-pad";

/** After a right code, hidden text shows without asking again for this long. */
const GRACE_MS = 2 * 60_000;
let unlockedUntil = 0;

/**
 * Asks for the app's passcode or password before a hidden value (a note's password or PIN) is
 * shown. With no lock set it lets the click straight through. `dialog` goes anywhere in the page.
 */
export function useRevealGuard(): {
	confirm: () => Promise<boolean>;
	dialog: ReactNode;
} {
	const lock = useQuery(lockStateQuery);
	const kind = lock.data?.kind ?? null;
	const [asking, setAsking] = useState(false);
	const answer = useRef<((ok: boolean) => void) | null>(null);

	const confirm = useCallback(() => {
		if (!kind || Date.now() < unlockedUntil) return Promise.resolve(true);

		return new Promise<boolean>((resolve) => {
			answer.current = resolve;
			setAsking(true);
		});
	}, [kind]);
	const finish = (ok: boolean) => {
		setAsking(false);
		answer.current?.(ok);
		answer.current = null;
	};

	const dialog =
		asking && kind ? (
			<Dialog open onOpenChange={({ open }) => !open && finish(false)}>
				<DialogContent className="max-w-sm">
					<DialogTitle className="sr-only">Show hidden text</DialogTitle>
					<UnlockPad
						kind={kind}
						title="Show hidden text"
						hint="Enter your code to see passwords and PINs"
						onCancel={() => finish(false)}
						onSubmit={async (secret) => {
							const { ok, wait } = await checkLock(secret);
							if (!ok)
								return wait > 0
									? `Too many tries. Wait ${wait} seconds.`
									: `Wrong ${kind}`;
							unlockedUntil = Date.now() + GRACE_MS;
							finish(true);

							return null;
						}}
					/>
				</DialogContent>
			</Dialog>
		) : null;

	return { confirm, dialog };
}
