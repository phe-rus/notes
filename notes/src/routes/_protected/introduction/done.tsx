import { CheckmarkCircleIcon } from "@passui/icons/checkmark-circle";
import { createFileRoute } from "@tanstack/react-router";
import { useSelector } from "@tanstack/react-store";
import { SetupHero } from "@/components/setup-hero";
import { SetupStep } from "@/components/setup-step";
import { completeOnboarding } from "@/features/onboarding/onboarding";
import { preferences } from "@/features/settings/preferences";
export const Route = createFileRoute("/_protected/introduction/done")({
	component: RouteComponent,
});
function RouteComponent() {
	const { displayName } = useSelector(preferences);
	const navigate = Route.useNavigate();
	const onFinish = () => {
		completeOnboarding();
		void navigate({ to: "/" });
	};
	return (
		<SetupStep
			hero={
				<SetupHero>
					<CheckmarkCircleIcon />
				</SetupHero>
			}
			title={displayName ? `You're all set, ${displayName}` : "You're all set"}
			subtitle="Your notebook is ready. Start with a note, or look around."
			primary={{ label: "Start writing", onClick: onFinish }}
		/>
	);
}
