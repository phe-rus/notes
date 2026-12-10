import { Button } from "@passui/react/button";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemTitle,
} from "@passui/react/item";
import { Switch } from "@passui/react/switch";
import { Text } from "@passui/react/text";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSelector } from "@tanstack/react-store";
import { useState } from "react";
import { lockStateQuery } from "@/features/security/lock";
import { LockPanel } from "@/features/security/lock-panel";
import {
	notebookPrivateQuery,
	setNotebookPrivate,
} from "@/features/security/privacy";
import {
	messageOf,
	recoveryWordsQueryOptions,
	revealRecoveryWords,
} from "@/features/security/status";
import { preferences, setPreference } from "./preferences";
import { GROUP, SwitchRow } from "./rows";

type RevealProps = {
	/** The 24 word phrase, which is the key itself, instead of five new words. */
	advanced: boolean;
	/** Words have been made before, so showing again replaces them. */
	replaces?: boolean;
};

function ReadableFiles() {
	const client = useQueryClient();
	const privacy = useQuery(notebookPrivateQuery);
	const [requested, setRequested] = useState<boolean | null>(null);
	const save = useMutation({
		mutationFn: setNotebookPrivate,
		onSettled: async () => {
			try {
				await client.invalidateQueries(notebookPrivateQuery);
			} finally {
				setRequested(null);
			}
		},
	});
	return (
		<Item className="[&>div]:h-auto! [&>div]:py-3">
			<ItemContent>
				<ItemTitle className="font-normal!">Private</ItemTitle>
				<ItemDescription className="whitespace-normal!">
					{privacy.isPending
						? "Loading readable file settings…"
						: privacy.data
							? "Readable file copies are off for this notebook. Your notes stay in the encrypted .notes folder."
							: "Ordinary notes and images have unencrypted readable copies beside .notes. Turn on Private to remove generated copies and stop creating them."}
				</ItemDescription>
				<Text size="footnote" tone="secondary" className="whitespace-normal">
					Files you added yourself and copies in backups stay. Outside edits
					must be saved or moved before Private can be enabled.
				</Text>
				{(privacy.isError || save.isError) && (
					<Text role="alert" tone="danger" size="footnote">
						{messageOf(save.error ?? privacy.error)}
					</Text>
				)}
				{save.isPending && (
					<Text role="status" tone="secondary" size="footnote">
						Updating readable files…
					</Text>
				)}
			</ItemContent>
			<ItemActions>
				<Switch
					aria-label="Private"
					checked={requested ?? privacy.data ?? false}
					disabled={privacy.isPending || privacy.isError || save.isPending}
					onCheckedChange={(value) => {
						setRequested(value);
						save.mutate(value);
					}}
				/>
			</ItemActions>
		</Item>
	);
}

/**
 * The inside of an opened row: a button that asks for the words, then the words
 * once, and Done. Closing the row removes them from the page.
 */
function Reveal({ advanced, replaces = false }: RevealProps) {
	const queryClient = useQueryClient();
	const [words, setWords] = useState<string[] | null>(null);
	const reveal = useMutation({
		mutationFn: () => revealRecoveryWords(advanced),
		onSuccess: (revealed) => {
			setWords(revealed);
			return queryClient.invalidateQueries({
				queryKey: recoveryWordsQueryOptions.queryKey,
			});
		},
	});

	if (words) {
		return (
			<>
				<ol
					aria-label={advanced ? "24 word phrase" : "Recovery words"}
					className="grid grid-cols-2 gap-x-6 gap-y-1 sm:grid-cols-3"
				>
					{words.map((word, index) => (
						<li key={`${index}-${word}`}>
							<Text as="span" tone="secondary">
								{index + 1}{" "}
							</Text>
							<Text as="span" weight="semibold">
								{word}
							</Text>
						</li>
					))}
				</ol>
				<Text tone="secondary" size="footnote">
					Anyone with these can open your notebook. They will not be shown
					again.
				</Text>
				<Button
					size="sm"
					variant="accent"
					className="self-end"
					onClick={() => setWords(null)}
				>
					Done
				</Button>
			</>
		);
	}

	return (
		<>
			{reveal.isError && <Text tone="danger">{messageOf(reveal.error)}</Text>}
			<Button
				size="sm"
				variant="secondary"
				className="self-start"
				isPending={reveal.isPending}
				onClick={() => reveal.mutate()}
			>
				{advanced ? "Show phrase" : replaces ? "Make new words" : "Show words"}
			</Button>
		</>
	);
}

/** Where the key lives, and the words that bring the notebook back if the keychain is lost. */
/** Security: what is shown in lists, then the lock and the keys. */
export function Security() {
	const value = useSelector(preferences);

	return (
		<>
			<ItemGroup size="sm" title="Privacy" className={GROUP}>
				<SwitchRow
					title="Hide sensitive titles"
					description="Lists show “Sensitive note” until it is opened and revealed."
					checked={value.hideSensitiveTitles}
					onChange={(v) => setPreference("hideSensitiveTitles", v)}
				/>
			</ItemGroup>
			<Encryption />
		</>
	);
}

function Encryption() {
	const { data: made = false } = useQuery(recoveryWordsQueryOptions);
	const lock = useQuery(lockStateQuery);
	const [open, setOpen] = useState<"words" | "phrase" | "lock" | null>(null);
	const toggle = (row: "words" | "phrase" | "lock") => (next: boolean) =>
		setOpen(next ? row : null);

	return (
		<ItemGroup
			className="[&>div]:divide-separator/20 [&>div]:border-separator/0 [&>div]:bg-paper [&>div]:[--squircle-radius:0.875rem]"
			size="sm"
			title="Encryption"
			footer="Recovery words open your notebook on a new device if this device's keychain is lost. They are shown on screen only, never saved."
		>
			<Item>
				<ItemContent>
					<ItemTitle className="font-normal!">Key storage</ItemTitle>
					<ItemDescription>Stored in this device's keychain</ItemDescription>
				</ItemContent>
				<ItemActions>
					<Text tone="secondary">Keychain</Text>
				</ItemActions>
			</Item>
			<ReadableFiles />
			<Item
				open={open === "lock"}
				onOpenChange={toggle("lock")}
				panel={open === "lock" ? <LockPanel /> : null}
			>
				<ItemContent>
					<ItemTitle className="font-normal!">Lock</ItemTitle>
					<ItemDescription>
						{lock.data?.kind
							? `Sensitive notes and locked folders open with a ${lock.data.kind}`
							: "Not set. Sensitive notes open with one tap"}
					</ItemDescription>
				</ItemContent>
			</Item>
			<Item
				open={open === "words"}
				onOpenChange={toggle("words")}
				panel={
					open === "words" ? <Reveal advanced={false} replaces={made} /> : null
				}
			>
				<ItemContent>
					<ItemTitle className="font-normal!">Recovery words</ItemTitle>
					<ItemDescription>
						{made
							? "Making new words stops the old ones working"
							: "Write them down and keep them somewhere safe"}
					</ItemDescription>
				</ItemContent>
			</Item>
			<Item
				open={open === "phrase"}
				onOpenChange={toggle("phrase")}
				panel={open === "phrase" ? <Reveal advanced /> : null}
			>
				<ItemContent>
					<ItemTitle className="font-normal!">24 word phrase</ItemTitle>
					<ItemDescription>
						The key itself, for advanced use. It does not change.
					</ItemDescription>
				</ItemContent>
			</Item>
		</ItemGroup>
	);
}
