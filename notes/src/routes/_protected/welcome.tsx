import { createFileRoute } from "@tanstack/react-router";
import { SetupFrame } from "@/components/setup-frame";
import { Onboarding } from "@/features/onboarding/onboarding";

export const Route = createFileRoute("/_protected/welcome")({
	staticData: { title: "Welcome" },
	component: () => (
		<SetupFrame>
			<Onboarding />
		</SetupFrame>
	),
});
