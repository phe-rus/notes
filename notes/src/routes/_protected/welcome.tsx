import { BellIcon } from "@passui/icons/bell";
import { BookIcon } from "@passui/icons/book";
import { CameraIcon } from "@passui/icons/camera";
import { CheckIcon } from "@passui/icons/check";
import { CheckmarkCircleIcon } from "@passui/icons/checkmark-circle";
import { KeyIcon } from "@passui/icons/key";
import { MicIcon } from "@passui/icons/mic";
import { PenIcon } from "@passui/icons/pen";
import { ReceiptIcon } from "@passui/icons/receipt";
import { useTheme } from "@passui/react/appearance";
import { Button } from "@passui/react/button";
import { Checkbox } from "@passui/react/checkbox";
import { cn } from "@passui/react/cn";
import { Input } from "@passui/react/input";
import { AccentPicker } from "@passui/react/swatch-picker";
import { Text } from "@passui/react/text";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { useSelector } from "@tanstack/react-store";
import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";
import { FlatChoice } from "@/components/flat-choice";
import { SetupFrame } from "@/components/setup-frame";
import { SetupHero } from "@/components/setup-hero";
import { SetupStep } from "@/components/setup-step";
import { AGREEMENT, AGREEMENT_TITLE } from "@/features/onboarding/agreement";
import {
	completeOnboarding,
	ONBOARDING_STEPS,
	onboardingPermissionMutationOptions,
	onboardingPermissionsQueryOptions,
	onboardingRecoveryMutationOptions,
	onboardingSearchSchema,
	onboardingState,
	resetOnboarding,
	saveOnboardingName,
	setOnboardingTextSize,
	updateOnboarding,
} from "@/features/onboarding/onboarding";
import { TEXT_SIZES } from "@/features/settings/appearance-boot";
import { preferences } from "@/features/settings/preferences";
import { type PermissionKind, settingsPlace } from "@/lib/permissions";

export const Route = createFileRoute("/_protected/welcome")({
	validateSearch: onboardingSearchSchema,
	beforeLoad: ({ search }) => {
		if (
			ONBOARDING_STEPS.indexOf(search.step ?? "welcome") > 1 &&
			!onboardingState.get().agreed
		)
			throw redirect({
				to: "/welcome",
				search: { step: "license" },
				replace: true,
			});
	},
	staticData: { title: "Welcome" },
	onEnter: resetOnboarding,
	onLeave: resetOnboarding,
	component: RouteComponent,
});

function RouteComponent() {
	const search = Route.useSearch();
	const navigate = Route.useNavigate();
	const client = useQueryClient();
	const { agreed, name, size } = useSelector(onboardingState);
	const { displayName } = useSelector(preferences);
	const { theme, setTheme } = useTheme();
	const permissionQuery = useQuery({
		...onboardingPermissionsQueryOptions,
		enabled: search.step === "permissions",
	});
	const request = useMutation(onboardingPermissionMutationOptions(client));
	const recovery = useMutation(onboardingRecoveryMutationOptions);
	const step = search.step ?? "welcome";
	const direction = search.direction === "back" ? -1 : 1;
	const steps = ONBOARDING_STEPS;
	const index = steps.indexOf(step);
	const current = theme ?? "system";
	const words = step === "backup" ? recovery.data : undefined;
	const states = permissionQuery.data ?? {
		microphone: "prompt",
		camera: "prompt",
		notifications: "prompt",
	};
	const points = [
		{
			icon: <PenIcon />,
			title: "Write anything",
			text: "Notes, journals, stories, lessons and plans, typed or by hand.",
		},
		{
			icon: <BookIcon />,
			title: "Make books",
			text: "Turn writing into books, or import e-books, comics and audiobooks.",
		},
		{
			icon: <MicIcon />,
			title: "Record and transcribe",
			text: "Speak, and Notables writes it down on this device.",
		},
		{
			icon: <ReceiptIcon />,
			title: "Invoices you can prove",
			text: "Signed receipts and invoices anyone can check.",
		},
	];
	const promises = [
		"Everything you write is stored on this device. No account is needed.",
		"Nothing is sent anywhere unless you publish it, share it, or turn on sync.",
		"Deleted things wait in Recently deleted for 30 days, then they're gone for good.",
	];
	const themes = [
		{ value: "light", label: "Light", paper: "#ffffff", ink: "#1c1c1e" },
		{ value: "dark", label: "Dark", paper: "#1c1c1e", ink: "#f2f2f7" },
		{ value: "system", label: "Auto", paper: "", ink: "" },
	] as const;
	const permissionRows = [
		{
			kind: "microphone",
			icon: <MicIcon />,
			title: "Microphone",
			text: "Record voice notes and have them written down, on this device.",
		},
		{
			kind: "camera",
			icon: <CameraIcon />,
			title: "Camera",
			text: "Scan receipts and invoices to check they're genuine.",
		},
		{
			kind: "notifications",
			icon: <BellIcon />,
			title: "Notifications",
			text: "Reminders for plans, birthdays and things you schedule.",
		},
	] satisfies ReadonlyArray<{
		kind: PermissionKind;
		icon: ReactNode;
		title: string;
		text: string;
	}>;
	const left = permissionRows.filter(({ kind }) => states[kind] === "prompt");
	const asking = request.isPending;
	const onGo = (to: number) => {
		if (step === "backup") recovery.reset();
		if (step === "name")
			updateOnboarding({ name: preferences.get().displayName });
		void navigate({
			search: {
				step: steps[Math.max(0, Math.min(steps.length - 1, to))],
				direction: to > index ? "forward" : "back",
			},
			replace: true,
		});
	};
	const onNext = () => onGo(index + 1);
	const onSaveName = () => {
		saveOnboardingName();
		onNext();
	};
	const onFinish = () => {
		completeOnboarding();
		void navigate({ to: "/" });
	};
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
							{step === "welcome" && (
								<SetupStep
									hero={
										<motion.img
											src="/mark.svg"
											alt=""
											initial={{ scale: 0.8, opacity: 0 }}
											animate={{ scale: 1, opacity: 1 }}
											transition={{
												type: "spring",
												stiffness: 300,
												damping: 22,
												delay: 0.08,
											}}
											className="size-24"
										/>
									}
									title="Welcome to Notables"
									subtitle="A calm place for everything you write, kept on your own devices."
									primary={{ label: "Get started", onClick: onNext }}
								>
									<ul className="flex w-full flex-col gap-4 text-start">
										{points.map((point, i) => (
											<motion.li
												key={point.title}
												initial={{ opacity: 0, y: 12 }}
												animate={{ opacity: 1, y: 0 }}
												transition={{
													type: "spring",
													stiffness: 300,
													damping: 30,
													delay: 0.2 + i * 0.07,
												}}
												className="flex items-start gap-4"
											>
												<span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft text-accent [&_svg]:size-5">
													{point.icon}
												</span>
												<span className="flex flex-col">
													<Text weight="semibold">{point.title}</Text>
													<Text
														tone="secondary"
														size="footnote"
														className="whitespace-normal"
													>
														{point.text}
													</Text>
												</span>
											</motion.li>
										))}
									</ul>
								</SetupStep>
							)}
							{step === "license" && (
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
											onCheckedChange={(on) =>
												updateOnboarding({ agreed: on === true })
											}
										>
											I've read this and agree to the license agreement
										</Checkbox>
									</div>
								</SetupStep>
							)}
							{step === "name" && (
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
											onChange={(event) =>
												updateOnboarding({ name: event.target.value })
											}
											className="text-center"
										/>
									</form>
								</SetupStep>
							)}
							{step === "look" && (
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
														weight={
															current === option.value ? "semibold" : undefined
														}
														tone={
															current === option.value ? undefined : "secondary"
														}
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
							)}
							{step === "permissions" && (
								<SetupStep
									title="Allow what you'll use"
									subtitle={`Each is optional and only asked for here. You can change them later in ${settingsPlace()}.`}
									primary={
										left.length > 0
											? {
													label: "Allow all",
													pending: asking,
													onClick: () => {
														request.mutate(left.map(({ kind }) => kind));
													},
												}
											: { label: "Continue", onClick: onNext, pending: asking }
									}
									secondary={
										left.length > 0
											? { label: "Not now", onClick: onNext }
											: undefined
									}
								>
									<ul className="squircle flex w-full list-none flex-col divide-y divide-separator/30 bg-paper p-0 text-start [--squircle-radius:1rem]">
										{permissionRows.map((row, i) => {
											const state =
												request.isPending &&
												request.variables.includes(row.kind) &&
												states[row.kind] === "prompt"
													? "asking"
													: states[row.kind];

											return (
												<motion.li
													key={row.kind}
													initial={{ opacity: 0, y: 10 }}
													animate={{ opacity: 1, y: 0 }}
													transition={{
														type: "spring",
														stiffness: 300,
														damping: 30,
														delay: 0.1 + i * 0.06,
													}}
													className="flex items-center gap-4 px-4 py-3"
												>
													<span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft text-accent [&_svg]:size-5">
														{row.icon}
													</span>
													<span className="flex min-w-0 grow flex-col">
														<Text weight="semibold">{row.title}</Text>
														<Text
															tone={state === "denied" ? "danger" : "secondary"}
															size="footnote"
															className="whitespace-normal"
														>
															{state === "denied"
																? `Turned off. To allow it, open ${settingsPlace()}.`
																: state === "unsupported"
																	? "Not available on this device."
																	: row.text}
														</Text>
													</span>
													{state === "granted" ? (
														<span className="flex shrink-0 items-center gap-1 text-footnote font-medium text-accent">
															<span className="[&_svg]:size-4">
																<CheckIcon />
															</span>
															Allowed
														</span>
													) : state === "prompt" || state === "asking" ? (
														<Button
															size="sm"
															variant="secondary"
															disabled={state === "asking"}
															onClick={() => request.mutate([row.kind])}
														>
															{state === "asking" ? "Asking…" : "Allow"}
														</Button>
													) : null}
												</motion.li>
											);
										})}
									</ul>
								</SetupStep>
							)}
							{step === "backup" && (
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
										words
											? undefined
											: { label: "Later in Settings", onClick: onNext }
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
											The words couldn't be made just now. You can get them
											later in Settings, under Security.
										</Text>
									)}
								</SetupStep>
							)}
							{step === "done" && (
								<SetupStep
									hero={
										<SetupHero>
											<CheckmarkCircleIcon />
										</SetupHero>
									}
									title={
										displayName
											? `You're all set, ${displayName}`
											: "You're all set"
									}
									subtitle="Your notebook is ready. Start with a note, or look around."
									primary={{ label: "Start writing", onClick: onFinish }}
								/>
							)}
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
