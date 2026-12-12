import { FaceIdIcon } from "@passui/icons/face-id";
import { FingerprintIcon } from "@passui/icons/fingerprint";
import { LockIcon } from "@passui/icons/lock";
import { Button } from "@passui/react/button";
import { cn } from "@passui/react/cn";
import { Input } from "@passui/react/input";
import { Text } from "@passui/react/text";
import { animate, motion, useMotionValue } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { biometric, type LockKind } from "./lock";

export const PASSCODE_LENGTH = 6;

type Props = {
	kind: LockKind;
	title?: string;
	hint?: string;
	/** Gets the secret; resolves to an error line, or null when it was right. */
	onSubmit: (secret: string) => Promise<string | null>;
	onCancel?: () => void;
};

/**
 * The unlock screen: six dots and a number pad for a passcode (digits from the keyboard work
 * too), or a password field. A wrong try shakes the dots; too many make it wait.
 */
export function UnlockPad({ kind, title, hint, onSubmit, onCancel }: Props) {
	const [typed, setTyped] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [busy, setBusy] = useState(false);
	const shake = useMotionValue(0);
	const sensor = biometric();
	const gone = useRef(false);
	useEffect(() => {
		// Set again on every mount: a remount (hot reload, strict mode) must not leave it "gone".
		gone.current = false;

		return () => {
			gone.current = true;
		};
	}, []);

	const submit = useCallback(
		async (secret: string) => {
			setBusy(true);
			const problem = await onSubmit(secret);
			if (gone.current) return;
			setBusy(false);
			if (problem) {
				setError(problem);
				setTyped("");
				void animate(shake, [0, -10, 10, -8, 8, -4, 4, 0], { duration: 0.4 });
			}
		},
		[onSubmit, shake],
	);

	const press = useCallback(
		(digit: string) => {
			if (busy) return;
			setError(null);
			setTyped((now) => {
				if (now.length >= PASSCODE_LENGTH) return now;
				const next = now + digit;
				if (next.length === PASSCODE_LENGTH)
					setTimeout(() => void submit(next), 120);

				return next;
			});
		},
		[busy, submit],
	);

	useEffect(() => {
		if (kind !== "passcode") return;
		const onKey = (event: KeyboardEvent) => {
			if (/^\d$/.test(event.key)) press(event.key);
			else if (event.key === "Backspace") setTyped((now) => now.slice(0, -1));
			else if (event.key === "Escape") onCancel?.();
		};
		window.addEventListener("keydown", onKey);

		return () => window.removeEventListener("keydown", onKey);
	}, [kind, press, onCancel]);

	const unlockWithBody = async () => {
		if (!sensor) return;
		if (await sensor.prompt()) void submit("");
	};

	return (
		<div className="mx-auto flex w-72 max-w-full flex-col items-center gap-5 py-6">
			<span className="grid size-14 place-items-center rounded-full bg-fill/60 text-label-secondary">
				<LockIcon aria-hidden className="size-6" />
			</span>
			<div className="grid gap-1 text-center">
				<Text size="title3" weight="semibold">
					{title ?? (kind === "passcode" ? "Enter passcode" : "Enter password")}
				</Text>
				<Text
					size="footnote"
					tone={error ? "danger" : "secondary"}
					role={error ? "alert" : undefined}
					className={cn("min-h-4 whitespace-normal", error && "text-danger!")}
				>
					{error ?? hint ?? " "}
				</Text>
			</div>
			{kind === "passcode" ? (
				<>
					<motion.div
						style={{ x: shake }}
						className="flex h-4 items-center gap-3.5"
						aria-label={`${typed.length} of ${PASSCODE_LENGTH} digits`}
					>
						{Array.from({ length: PASSCODE_LENGTH }, (_, i) => (
							<span
								key={i}
								className={cn(
									"size-3 rounded-full border-[1.5px] border-label-tertiary transition-all duration-150",
									i < typed.length && "scale-110 border-label bg-label",
								)}
							/>
						))}
					</motion.div>
					<div className="grid grid-cols-3 gap-x-4 gap-y-3">
						{["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((digit) => (
							<Key key={digit} onPress={() => press(digit)}>
								{digit}
							</Key>
						))}
						{sensor ? (
							<Key
								quiet
								label="Unlock with your face or fingerprint"
								onPress={unlockWithBody}
							>
								{sensor.kind === "face" ? (
									<FaceIdIcon className="size-6" />
								) : (
									<FingerprintIcon className="size-6" />
								)}
							</Key>
						) : (
							<span />
						)}
						<Key onPress={() => press("0")}>0</Key>
						<Key
							quiet
							label="Delete"
							onPress={() => setTyped((now) => now.slice(0, -1))}
						>
							<span aria-hidden className="text-xl">
								⌫
							</span>
						</Key>
					</div>
				</>
			) : (
				<form
					className="grid w-full gap-3"
					onSubmit={(event) => {
						event.preventDefault();
						if (typed) void submit(typed);
					}}
				>
					<motion.div style={{ x: shake }}>
						<Input
							autoFocus
							type="password"
							aria-label="Password"
							placeholder="Password"
							value={typed}
							onChange={(event) => {
								setError(null);
								setTyped(event.target.value);
							}}
						/>
					</motion.div>
					<div className="flex items-center gap-2">
						{sensor && (
							<Button
								type="button"
								variant="secondary"
								aria-label="Unlock with your face or fingerprint"
								onClick={unlockWithBody}
							>
								{sensor.kind === "face" ? <FaceIdIcon /> : <FingerprintIcon />}
							</Button>
						)}
						<Button type="submit" className="grow" disabled={!typed || busy}>
							Unlock
						</Button>
					</div>
				</form>
			)}
			{onCancel && (
				<Button variant="ghost" size="sm" onClick={onCancel}>
					Cancel
				</Button>
			)}
		</div>
	);
}

function Key({
	children,
	onPress,
	quiet,
	label,
}: {
	children: React.ReactNode;
	onPress: () => void;
	quiet?: boolean;
	label?: string;
}) {
	return (
		<button
			type="button"
			aria-label={label}
			onMouseDown={(event) => event.preventDefault()}
			onClick={onPress}
			className={cn(
				"grid size-16 place-items-center rounded-full text-title2 font-normal tabular-nums transition-[background-color,scale] duration-100 active:scale-95",
				quiet
					? "text-label-secondary hover:bg-fill/40"
					: "bg-fill/60 text-label hover:bg-fill active:bg-fill-strong",
			)}
		>
			{children}
		</button>
	);
}
