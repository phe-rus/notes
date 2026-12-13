import { useTheme } from "@passui/react/appearance";
import { Button } from "@passui/react/button";
import { cn } from "@passui/react/cn";
import { AccentPicker } from "@passui/react/swatch-picker";
import { Text } from "@passui/react/text";
import { createFileRoute } from "@tanstack/react-router";
import { useSelector } from "@tanstack/react-store";
import { FlatChoice } from "@/components/flat-choice";
import { SetupStep } from "@/components/setup-step";
import { useIntroductionNavigation } from "@/features/onboarding/introduction";
import {
	onboardingState,
	setOnboardingTextSize,
} from "@/features/onboarding/onboarding";
import { TEXT_SIZES } from "@/features/settings/appearance-boot";
export const Route = createFileRoute("/_protected/introduction/look")({
	component: RouteComponent,
});
function RouteComponent() {
	const { onNext } = useIntroductionNavigation();
	const { size } = useSelector(onboardingState);
	const { theme, setTheme } = useTheme();
	const current = theme ?? "system";
	const themes = [
		{ value: "light", label: "Light", paper: "#ffffff", ink: "#1c1c1e" },
		{ value: "dark", label: "Dark", paper: "#1c1c1e", ink: "#f2f2f7" },
		{ value: "system", label: "Auto", paper: "", ink: "" },
	] as const;

	return (
		<SetupStep
			title="Make it yours"
			subtitle="Pick how Notables looks. You can change it any time in Settings."
			primary={{ label: "Continue", onClick: onNext }}
		>
			<div className="flex w-full flex-col gap-5">
				<div className="grid grid-cols-3 gap-3">
					{themes.map((option) => (
						<Button
							key={option.value}
							type="button"
							variant="ghost"
							aria-pressed={current === option.value}
							onClick={() => setTheme(option.value)}
							className="group flex h-auto flex-col items-center gap-2 rounded-none p-0 font-normal hover:bg-transparent"
						>
							<span
								className={cn(
									"squircle relative block h-24 w-full overflow-hidden ring-2 ring-offset-2 ring-offset-background transition-all [--squircle-radius:0.875rem]",
									current === option.value
										? "ring-accent"
										: "ring-label/10 group-hover:ring-label/25",
								)}
								style={
									option.paper
										? { background: option.paper }
										: {
												background: `linear-gradient(115deg, ${themes[0].paper} 50%, ${themes[1].paper} 50%)`,
											}
								}
							>
								<span className="absolute inset-x-3 top-4 flex flex-col gap-1.5">
									<i
										className="h-1.5 w-3/5 rounded-full"
										style={{
											background: option.ink || "#8e8e93",
											opacity: 0.9,
										}}
									/>
									<i
										className="h-1 w-full rounded-full"
										style={{
											background: option.ink || "#8e8e93",
											opacity: 0.35,
										}}
									/>
									<i
										className="h-1 w-4/5 rounded-full"
										style={{
											background: option.ink || "#8e8e93",
											opacity: 0.35,
										}}
									/>
								</span>
							</span>
							<Text
								size="footnote"
								weight={current === option.value ? "semibold" : undefined}
								tone={current === option.value ? undefined : "secondary"}
							>
								{option.label}
							</Text>
						</Button>
					))}
				</div>
				<div className="flex flex-col items-center gap-2">
					<Text size="footnote" tone="secondary">
						Accent
					</Text>
					<AccentPicker size="lg" label="Accent colour" />
				</div>
				<div className="flex flex-col items-center gap-2">
					<Text size="footnote" tone="secondary">
						Text size
					</Text>
					<FlatChoice
						label="Text size"
						value={size}
						onChange={(next) => {
							setOnboardingTextSize(next);
						}}
						options={TEXT_SIZES}
					/>
				</div>
			</div>
		</SetupStep>
	);
}
