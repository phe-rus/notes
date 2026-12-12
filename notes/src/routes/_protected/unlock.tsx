import { LockIcon } from "@passui/icons/lock";
import { NoteIcon } from "@passui/icons/note";
import { Button } from "@passui/react/button";
import { Input } from "@passui/react/input";
import { Text } from "@passui/react/text";
import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";
import {
	cryptoStatusQueryOptions,
	type LockReason,
	messageOf,
	restoreWithPhrase,
	retryKeychain,
} from "@/features/security/status";

/** What stopped the notebook opening, and what is safe to do about it. */
const REASONS: Record<LockReason, string> = {
	keychain_unavailable:
		"This device keeps your notebook's key in its keychain, and the keychain isn't answering. Unlock it if it is locked, then try again.",
	no_key:
		"Your notebook is here, but this device doesn't have its key. Nothing has been changed.",
	wrong_key:
		"The key on this device belongs to a different notebook. Nothing has been changed.",
	notebook_missing:
		"The notebook folder can't be found. Nothing has been changed and no new notebook was made.",
	header_damaged:
		"The notebook's header file can't be read. Nothing has been changed.",
	unreadable: "The notebook's folder can't be read.",
};

export const Route = createFileRoute("/_protected/unlock")({
	staticData: { title: "Unlock" },
	beforeLoad: async ({ context }) => {
		const status = await context.queryClient.fetchQuery(
			cryptoStatusQueryOptions,
		);
		if (status.state === "unlocked") throw redirect({ to: "/" });
	},
	component: RouteComponent,
});

function RouteComponent() {
	const navigate = Route.useNavigate();
	const queryClient = useQueryClient();
	const [reason, setReason] = useState<LockReason>(() => {
		const status = queryClient.getQueryData(cryptoStatusQueryOptions.queryKey);

		return status?.state === "locked"
			? status.lockReason
			: "keychain_unavailable";
	});
	const [trying, setTrying] = useState(false);
	const [phrase, setPhrase] = useState("");
	const [problem, setProblem] = useState<string | null>(null);

	/** Once open, everything that was read while locked is read again. */
	const opened = async () => {
		queryClient.setQueryData(cryptoStatusQueryOptions.queryKey, {
			state: "unlocked",
		});
		await queryClient.invalidateQueries();
		await navigate({ to: "/" });
	};

	const retry = async () => {
		setTrying(true);
		const status = await retryKeychain();
		queryClient.setQueryData(cryptoStatusQueryOptions.queryKey, status);
		if (status.state === "unlocked") return opened();
		setReason(status.lockReason);
		setTrying(false);
	};

	const restore = async () => {
		setTrying(true);
		setProblem(null);
		try {
			await restoreWithPhrase(phrase);
			await opened();
		} catch (error) {
			setProblem(messageOf(error));
			setTrying(false);
		}
	};

	const needsWords = reason === "no_key" || reason === "wrong_key";
	const [words, setWords] = useState(false);

	return (
		<main className="grid h-dvh place-items-center bg-background px-8">
			<div className="grid w-full max-w-sm justify-items-center gap-3 text-center">
				<span className="relative mb-4">
					<span className="grid size-16 place-items-center rounded-[18px] bg-linear-to-br from-[#e8946a] via-[#d0668a] to-[#c0587a] text-white shadow-[0_6px_18px_rgba(190,80,110,0.28)]">
						<NoteIcon className="size-8" />
					</span>
					<span className="absolute -end-3 -top-3 grid size-9 place-items-center rounded-full bg-paper text-accent-text shadow-[0_2px_8px_rgba(40,30,0,0.14)]">
						<LockIcon className="size-[18px]" />
					</span>
				</span>
				<Text as="h1" weight="bold" className="text-[26px]! leading-8!">
					Notables is locked
				</Text>
				<Text tone="secondary" size="subheadline" className="px-2">
					{REASONS[reason]}
				</Text>
				<Button
					variant="accent"
					className="mt-3 h-12 w-full rounded-full"
					onClick={retry}
					disabled={trying}
				>
					Unlock
				</Button>
				{needsWords && !words && (
					<button
						type="button"
						className="text-accent-text text-subheadline"
						onClick={() => setWords(true)}
					>
						Use recovery words
					</button>
				)}
				{needsWords && words && (
					<form
						className="grid w-full gap-2"
						onSubmit={(event) => {
							event.preventDefault();
							void restore();
						}}
					>
						<Input
							autoFocus
							aria-label="Recovery words"
							placeholder="Recovery words"
							autoComplete="off"
							spellCheck={false}
							value={phrase}
							onChange={(event) => setPhrase(event.target.value)}
						/>
						{problem && <Text tone="danger">{problem}</Text>}
						<Button
							type="submit"
							variant="secondary"
							className="h-11 w-full rounded-full"
							disabled={trying || !phrase.trim()}
						>
							Open with recovery words
						</Button>
					</form>
				)}
			</div>
		</main>
	);
}
