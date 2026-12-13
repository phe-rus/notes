import { useLocation, useNavigate } from "@tanstack/react-router";
import { preferences } from "@/features/settings/preferences";
import { ONBOARDING_STEPS, updateOnboarding } from "./onboarding";
export const INTRODUCTION_PATHS = [
	"/introduction",
	"/introduction/license",
	"/introduction/name",
	"/introduction/look",
	"/introduction/permissions",
	"/introduction/backup",
	"/introduction/done",
] as const;
export function introductionStepOf(pathname: string) {
	const paths: readonly string[] = INTRODUCTION_PATHS;
	const index = paths.indexOf(pathname.replace(/\/$/, ""));
	return ONBOARDING_STEPS[index] ?? "welcome";
}
export function useIntroductionNavigation() {
	const navigate = useNavigate();
	const step = useLocation({
		select: (location) => introductionStepOf(location.pathname),
	});
	const index = ONBOARDING_STEPS.indexOf(step);
	const onGo = (to: number) => {
		if (step === "name")
			updateOnboarding({ name: preferences.get().displayName });
		void navigate({
			to: INTRODUCTION_PATHS[
				Math.max(0, Math.min(ONBOARDING_STEPS.length - 1, to))
			],
			search: { direction: to > index ? "forward" : "back" },
			replace: true,
		});
	};
	return { step, index, onGo, onNext: () => onGo(index + 1) };
}
