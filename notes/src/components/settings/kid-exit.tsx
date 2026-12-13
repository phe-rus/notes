import { LockIcon } from "@passui/icons/lock";
import { Button } from "@passui/react/button";
import { Dialog, DialogContent, DialogTitle } from "@passui/react/dialog";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { checkLock, lockStateQuery } from "@/features/security/lock";
import { UnlockPad } from "@/features/security/unlock-pad";
import { switchKidMode } from "@/features/settings/appearance-boot";

/**
 * The only way out of kid mode: a grown-up types the passcode or password. Kid mode cannot be
 * switched on without one (Settings enforces it), so there is always something to ask for.
 */
export function KidExit() {
	const lock = useQuery(lockStateQuery);
	const navigate = useNavigate();
	const [open, setOpen] = useState(false);

	return (
		<>
			<Button
				variant="ghost"
				size="sm"
				className="gap-2"
				onClick={() => setOpen(true)}
			>
				<LockIcon className="size-4" />
				Grown-ups
			</Button>
			{open && lock.data?.kind && (
				<Dialog open onOpenChange={({ open: next }) => !next && setOpen(false)}>
					<DialogContent className="max-w-sm">
						<DialogTitle className="sr-only">Grown-ups only</DialogTitle>
						<UnlockPad
							kind={lock.data.kind}
							title="Grown-ups only"
							hint="Enter the code to leave kid mode"
							onCancel={() => setOpen(false)}
							onSubmit={async (secret) => {
								const { ok, wait } = await checkLock(secret);
								if (!ok)
									return wait > 0
										? `Too many tries. Wait ${wait} seconds.`
										: "Wrong code";
								switchKidMode(false);
								setOpen(false);
								void navigate({ to: "/" });

								return null;
							}}
						/>
					</DialogContent>
				</Dialog>
			)}
		</>
	);
}
