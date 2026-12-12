import { Button } from "@passui/react/button";
import { Text } from "@passui/react/text";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
	checkLock,
	clearLock,
	type LockKind,
	lockStateQuery,
	setLock,
} from "./lock";
import { messageOf } from "./status";
import { UnlockPad } from "./unlock-pad";

type Step =
	| { at: "idle" }
	| { at: "choose"; current?: string }
	| { at: "current"; then: "change" | "remove" }
	| { at: "new"; kind: LockKind; current?: string }
	| { at: "confirm"; kind: LockKind; first: string; current?: string };

/** Setting, changing and removing the lock on sensitive notes and locked folders. */
export function LockPanel() {
	const client = useQueryClient();
	const lock = useQuery(lockStateQuery);
	const [step, setStep] = useState<Step>({ at: "idle" });
	const kind = lock.data?.kind ?? null;
	const done = async () => {
		await client.invalidateQueries(lockStateQuery);
		setStep({ at: "idle" });
	};
	const wrong = (kindNow: LockKind) =>
		kindNow === "passcode" ? "Wrong passcode" : "Wrong password";

	if (step.at === "idle") {
		return (
			<div className="grid gap-3 px-1 py-2">
				<Text size="footnote" tone="secondary" className="whitespace-normal">
					{kind
						? `A ${kind} opens sensitive notes and locked folders on this device. It stops someone using your open notebook, and does not replace your recovery words.`
						: "Ask for a passcode or password before a sensitive note or a locked folder opens."}
				</Text>
				<div className="flex flex-wrap gap-2">
					{kind ? (
						<>
							<Button
								variant="secondary"
								size="sm"
								onClick={() => setStep({ at: "current", then: "change" })}
							>
								Change
							</Button>
							<Button
								variant="ghost"
								size="sm"
								className="text-danger!"
								onClick={() => setStep({ at: "current", then: "remove" })}
							>
								Remove
							</Button>
						</>
					) : (
						<Button
							variant="secondary"
							size="sm"
							onClick={() => setStep({ at: "choose" })}
						>
							Set a lock
						</Button>
					)}
				</div>
			</div>
		);
	}

	if (step.at === "choose") {
		return (
			<div className="grid gap-3 px-1 py-3">
				<Text size="subheadline" weight="semibold">
					What should open it?
				</Text>
				<div className="flex flex-wrap gap-2">
					<Button
						variant="secondary"
						onClick={() =>
							setStep({ at: "new", kind: "passcode", current: step.current })
						}
					>
						Passcode · 6 digits
					</Button>
					<Button
						variant="secondary"
						onClick={() =>
							setStep({ at: "new", kind: "password", current: step.current })
						}
					>
						Password
					</Button>
					<Button variant="ghost" onClick={() => setStep({ at: "idle" })}>
						Cancel
					</Button>
				</div>
			</div>
		);
	}

	if (step.at === "current" && kind) {
		return (
			<UnlockPad
				key={`current-${step.then}`}
				kind={kind}
				title={
					step.then === "remove" ? "Remove the lock" : "Enter the current one"
				}
				onCancel={() => setStep({ at: "idle" })}
				onSubmit={async (secret) => {
					if (step.then === "change") {
						const { ok, wait } = await checkLock(secret);
						if (!ok) return wait > 0 ? `Wait ${wait} seconds.` : wrong(kind);
						setStep({ at: "choose", current: secret });

						return null;
					}
					try {
						await clearLock(secret);
						await done();

						return null;
					} catch (error) {
						return messageOf(error);
					}
				}}
			/>
		);
	}

	if (step.at === "new") {
		return (
			<UnlockPad
				key={`new-${step.kind}`}
				kind={step.kind}
				title={
					step.kind === "passcode" ? "Choose a passcode" : "Choose a password"
				}
				hint={step.kind === "password" ? "At least 6 characters" : undefined}
				onCancel={() => setStep({ at: "idle" })}
				onSubmit={async (secret) => {
					if (step.kind === "password" && secret.length < 6)
						return "Use at least 6 characters";
					setStep({
						at: "confirm",
						kind: step.kind,
						first: secret,
						current: step.current,
					});

					return null;
				}}
			/>
		);
	}

	if (step.at === "confirm") {
		return (
			<UnlockPad
				key={`confirm-${step.kind}`}
				kind={step.kind}
				title={step.kind === "passcode" ? "Enter it again" : "Type it again"}
				onCancel={() => setStep({ at: "idle" })}
				onSubmit={async (secret) => {
					if (secret !== step.first) return "They do not match. Try again.";
					try {
						await setLock({
							kind: step.kind,
							secret,
							current: step.current,
						});
						await done();

						return null;
					} catch (error) {
						return messageOf(error);
					}
				}}
			/>
		);
	}

	return null;
}
