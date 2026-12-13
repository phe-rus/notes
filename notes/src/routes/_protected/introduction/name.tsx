import { Input } from "@passui/react/input";
import { createFileRoute } from "@tanstack/react-router";
import { useSelector } from "@tanstack/react-store";
import { SetupStep } from "@/components/setup-step";
import { useIntroductionNavigation } from "@/features/onboarding/introduction";
import {
	onboardingState,
	saveOnboardingName,
	updateOnboarding,
} from "@/features/onboarding/onboarding";
export const Route = createFileRoute("/_protected/introduction/name")({
	component: RouteComponent,
});
function RouteComponent() {
	const { onNext } = useIntroductionNavigation();
	const { name } = useSelector(onboardingState);
	const onSaveName = () => {
		saveOnboardingName();
		onNext();
	};
	return (
		<SetupStep
			title="What should we call you?"
			subtitle="Your name goes on books you make and pages you publish. It stays on this device."
			primary={{ label: "Continue", onClick: onSaveName }}
			secondary={{ label: "Not now", onClick: onNext }}
		>
			<form
				className="w-full"
				onSubmit={(event) => {
					event.preventDefault();
					onSaveName();
				}}
			>
				<Input
					aria-label="Your name"
					placeholder="Your name"
					value={name}
					maxLength={40}
					autoComplete="given-name"
					onChange={(event) => updateOnboarding({ name: event.target.value })}
					className="text-center"
				/>
			</form>
		</SetupStep>
	);
}
