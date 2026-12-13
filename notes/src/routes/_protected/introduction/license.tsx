import { CheckIcon } from "@passui/icons/check";
import { Checkbox } from "@passui/react/checkbox";
import { Text } from "@passui/react/text";
import { createFileRoute } from "@tanstack/react-router";
import { useSelector } from "@tanstack/react-store";
import { SetupStep } from "@/components/setup-step";
import { AGREEMENT, AGREEMENT_TITLE } from "@/features/onboarding/agreement";
import { useIntroductionNavigation } from "@/features/onboarding/introduction";
import {
	onboardingState,
	updateOnboarding,
} from "@/features/onboarding/onboarding";
export const Route = createFileRoute("/_protected/introduction/license")({
	component: RouteComponent,
});
function RouteComponent() {
	const { onNext } = useIntroductionNavigation();
	const { agreed } = useSelector(onboardingState);
	const promises = [
		"Everything you write is stored on this device. No account is needed.",
		"Nothing is sent anywhere unless you publish it, share it, or turn on sync.",
		"Deleted things wait in Recently deleted for 30 days, then they're gone for good.",
	];

	return (
		<SetupStep
			title="Your words stay yours"
			subtitle="Before you start, here is what you can count on, and the license agreement for the app."
			primary={{
				label: "Continue",
				onClick: onNext,
				disabled: !agreed,
			}}
		>
			<ul className="flex w-full list-none flex-col gap-3 p-0 text-start">
				{promises.map((line) => (
					<li key={line} className="flex gap-3">
						<span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-accent text-on-accent [&_svg]:size-3">
							<CheckIcon />
						</span>
						<Text size="subheadline" className="whitespace-normal">
							{line}
						</Text>
					</li>
				))}
			</ul>
			<div className="squircle flex max-h-44 w-full flex-col gap-3 overflow-y-auto bg-paper p-4 text-start [--squircle-radius:1rem]">
				<Text size="footnote" weight="semibold">
					{AGREEMENT_TITLE}
				</Text>
				{AGREEMENT.map((part) => (
					<div key={part.heading} className="flex flex-col gap-0.5">
						<Text size="caption" weight="semibold">
							{part.heading}
						</Text>
						<Text
							tone="secondary"
							size="caption"
							className="whitespace-normal leading-relaxed"
						>
							{part.body}
						</Text>
					</div>
				))}
			</div>
			<div className="squircle w-full bg-paper px-4 py-3 text-start [--squircle-radius:1rem]">
				<Checkbox
					checked={agreed}
					onCheckedChange={(on) => updateOnboarding({ agreed: on === true })}
				>
					I've read this and agree to the license agreement
				</Checkbox>
			</div>
		</SetupStep>
	);
}
