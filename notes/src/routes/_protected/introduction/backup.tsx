import { KeyIcon } from "@passui/icons/key";
import { Text } from "@passui/react/text";
import { useMutation } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { motion } from "motion/react";
import { useEffect } from "react";
import { SetupHero } from "@/components/setup-hero";
import { SetupStep } from "@/components/setup-step";
import { useIntroductionNavigation } from "@/features/onboarding/introduction";
import { onboardingRecoveryMutationOptions } from "@/features/onboarding/onboarding";
export const Route = createFileRoute("/_protected/introduction/backup")({
	component: RouteComponent,
});
function RouteComponent() {
	const { onNext } = useIntroductionNavigation();
	const recovery = useMutation(onboardingRecoveryMutationOptions);
	const words = recovery.data;
	const reset = recovery.reset;
	useEffect(() => () => reset(), [reset]);
	return (
		<SetupStep
			hero={
				!words && (
					<SetupHero>
						<KeyIcon />
					</SetupHero>
				)
			}
			title={words ? "Keep these safe" : "A way back in"}
			subtitle={
				words
					? "Write them down somewhere only you can find. They open your notebook on a new device, and they won't be shown again."
					: "Your key lives in this device's keychain. Recovery words open your notebook if you ever lose it."
			}
			primary={
				words
					? { label: "I've saved them", onClick: onNext }
					: {
							label: "Show recovery words",
							onClick: () => recovery.mutate(),
							pending: recovery.isPending,
						}
			}
			secondary={
				words ? undefined : { label: "Later in Settings", onClick: onNext }
			}
		>
			{words && (
				<motion.ol
					aria-label="Recovery words"
					initial={{ opacity: 0, y: 8 }}
					animate={{ opacity: 1, y: 0 }}
					className="squircle grid w-full list-none grid-cols-2 gap-x-6 gap-y-2 bg-paper p-5 text-start [--squircle-radius:1rem]"
				>
					{words.map((word, i) => (
						<li key={`${i}-${word}`}>
							<Text as="span" tone="secondary">
								{i + 1}{" "}
							</Text>
							<Text as="span" weight="semibold">
								{word}
							</Text>
						</li>
					))}
				</motion.ol>
			)}
			{recovery.isError && (
				<Text role="alert" tone="danger" size="footnote">
					The words couldn't be made just now. You can get them later in
					Settings, under Security.
				</Text>
			)}
		</SetupStep>
	);
}
