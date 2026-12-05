import { Button } from "@passui/react/button";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemTitle,
} from "@passui/react/item";
import { Text } from "@passui/react/text";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
	messageOf,
	recoveryWordsQueryOptions,
	revealRecoveryWords,
} from "@/features/security/status";

type RevealProps = {
	/** The 24 word phrase, which is the key itself, instead of five new words. */
	advanced: boolean;
	/** Words have been made before, so showing again replaces them. */
	replaces?: boolean;
};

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
export function Security() {
	const { data: made = false } = useQuery(recoveryWordsQueryOptions);
	const [open, setOpen] = useState<"words" | "phrase" | null>(null);
	const toggle = (row: "words" | "phrase") => (next: boolean) =>
		setOpen(next ? row : null);

	return (
		<ItemGroup
			className="[&>div]:divide-separator/50 [&>div]:border-separator/50 [&>div]:bg-paper [&>div]:[--squircle-radius:0.875rem]"
			size="sm"
			title="Encryption"
			footer="Recovery words open your notebook on a new device if this device's keychain is lost. They are shown on screen only, never saved."
		>
			<Item className="p-0! [&>div]:h-auto! [&>div]:min-h-11! [&>div]:px-3! [&>div]:py-1.5!">
				<ItemContent>
					<ItemTitle className="font-normal!">Key storage</ItemTitle>
					<ItemDescription>The key never leaves this device</ItemDescription>
				</ItemContent>
				<ItemActions>
					<Text tone="secondary">Keychain</Text>
				</ItemActions>
			</Item>
			<Item
				className="p-0! [&>div]:h-auto! [&>div]:min-h-11! [&>div]:px-3! [&>div]:py-1.5!"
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
				className="p-0! [&>div]:h-auto! [&>div]:min-h-11! [&>div]:px-3! [&>div]:py-1.5!"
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
