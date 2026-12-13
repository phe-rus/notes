import { Button } from "@passui/react/button";
import { cn } from "@passui/react/cn";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { AnimatePresence, motion } from "motion/react";
import { SetupFrame } from "@/components/setup-frame";
import {
	introductionStepOf,
	useIntroductionNavigation,
} from "@/features/onboarding/introduction";
import {
	ONBOARDING_STEPS,
	onboardingSearchSchema,
	onboardingState,
	resetOnboarding,
} from "@/features/onboarding/onboarding";
export const Route = createFileRoute("/_protected/introduction")({
	validateSearch: onboardingSearchSchema,
	beforeLoad: ({ location }) => {
		if (
			ONBOARDING_STEPS.indexOf(introductionStepOf(location.pathname)) > 1 &&
			!onboardingState.get().agreed
		)
			throw redirect({ to: "/introduction/license", replace: true });
	},
	staticData: { title: "Welcome" },
	onEnter: resetOnboarding,
	onLeave: resetOnboarding,
	component: RouteComponent,
});
function RouteComponent() {
	const search = Route.useSearch();
	const { step, index, onGo } = useIntroductionNavigation();
	const direction = search.direction === "back" ? -1 : 1;
	const steps = ONBOARDING_STEPS;
	return (
		<SetupFrame>
			<main className="flex h-full flex-col bg-background text-label pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] in-data-desktop:overflow-x-hidden in-data-desktop:overflow-y-auto in-data-desktop:pt-16">
				<header className="mx-auto flex h-10 w-full max-w-md items-center justify-between px-6 in-data-desktop:shrink-0">
					<Button
						type="button"
						variant="ghost"
						onClick={() => onGo(index - 1)}
						className={cn(
							"h-auto p-0 font-normal text-body text-accent transition-opacity",
							index === 0 || step === "done"
								? "pointer-events-none opacity-0"
								: "opacity-100",
						)}
					>
						Back
					</Button>
					<Button
						type="button"
						variant="ghost"
						onClick={() => onGo(steps.length - 1)}
						className={cn(
							"h-auto p-0 font-normal text-body text-label-secondary transition-opacity hover:text-label",
							index <= steps.indexOf("license") || step === "done"
								? "pointer-events-none opacity-0"
								: "opacity-100",
						)}
					>
						Skip
					</Button>
				</header>

				<div className="relative mx-auto w-full max-w-md min-h-0 flex-1 overflow-hidden in-data-desktop:min-h-fit in-data-desktop:overflow-visible">
					<AnimatePresence mode="popLayout" custom={direction} initial={false}>
						<motion.section
							key={step}
							custom={direction}
							variants={{
								enter: (d: number) => ({ opacity: 0, x: d * 40, scale: 0.98 }),
								center: { opacity: 1, x: 0, scale: 1 },
								exit: (d: number) => ({ opacity: 0, x: d * -40, scale: 0.98 }),
							}}
							initial="enter"
							animate="center"
							exit="exit"
							transition={{ type: "spring", stiffness: 360, damping: 38 }}
							className="absolute inset-0 flex flex-col overflow-y-auto in-data-desktop:relative in-data-desktop:inset-auto in-data-desktop:h-full in-data-desktop:overflow-visible"
						>
							<Outlet />
						</motion.section>
					</AnimatePresence>
				</div>

				<nav
					aria-label="Progress"
					className="mx-auto flex h-6 items-center justify-center gap-2 in-data-desktop:shrink-0"
				>
					{steps.map((name, i) => (
						<span
							key={name}
							className={cn(
								"size-1.5 rounded-full transition-all duration-300",
								i === index ? "w-4 bg-accent" : "bg-label/20",
							)}
						/>
					))}
				</nav>
			</main>
		</SetupFrame>
	);
}
