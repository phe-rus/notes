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

	return (
		<main className="grid h-dvh place-items-center bg-background px-4">
			<div className="grid w-full max-w-sm gap-4">
				<Text as="h1" size="title2" weight="semibold">
					Your notebook is locked
				</Text>
				<Text tone="secondary">{REASONS[reason]}</Text>
				<Button variant="accent" onClick={retry} disabled={trying}>
					Try again
				</Button>
				{(reason === "no_key" || reason === "wrong_key") && (
					<form
						className="grid gap-2"
						onSubmit={(event) => {
							event.preventDefault();
							void restore();
						}}
					>
						<Input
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
