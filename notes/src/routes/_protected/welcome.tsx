import { createFileRoute } from "@tanstack/react-router";
import { Onboarding } from "@/features/onboarding/onboarding";

export const Route = createFileRoute("/_protected/welcome")({
	staticData: { title: "Welcome" },
	component: Onboarding,
});
