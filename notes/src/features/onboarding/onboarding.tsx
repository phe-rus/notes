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
import { useNavigate } from "@tanstack/react-router";
import { AnimatePresence, motion } from "motion/react";
import { type ReactNode, useEffect, useState } from "react";
import { FlatChoice } from "@/components/flat-choice";
import { revealRecoveryWords } from "@/features/security/status";
import {
	applyTextSize,
	readTextSize,
	TEXT_SIZES,
	type TextSize,
} from "@/features/settings/appearance-boot";
import { preferences, setPreference } from "@/features/settings/preferences";
import {
	type PermissionKind,
	type PermissionState,
	permissionState,
	requestPermission,
	settingsPlace,
} from "@/lib/permissions";
import { AGREEMENT, AGREEMENT_TITLE } from "./agreement";

export const ONBOARDED_KEY = "notables:onboarded";
const LICENCE_KEY = "notables:license";

export const onboarded = () => {
	try {
		return localStorage.getItem(ONBOARDED_KEY) === "1";
	} catch {
		return true;
	}
};

const STEPS = [
	"welcome",
	"license",
	"name",
	"look",
	"permissions",
	"backup",
	"done",
] as const;
type Step = (typeof STEPS)[number];

/** One idea to a screen, a big title, plain words, and every step skippable. */
export function Onboarding() {
	const navigate = useNavigate();
	const [index, setIndex] = useState(0);
	const [direction, setDirection] = useState(1);
	const [agreed, setAgreed] = useState(false);
	const step: Step = STEPS[index];

	const go = (to: number) => {
		setDirection(to > index ? 1 : -1);
		setIndex(Math.max(0, Math.min(STEPS.length - 1, to)));
	};
	const next = () => go(index + 1);
	const finish = () => {
		try {
			localStorage.setItem(LICENCE_KEY, "agreement-2026");
			localStorage.setItem(ONBOARDED_KEY, "1");
		} catch {
			/* Asked again next time if storage is unavailable. */
		}
		void navigate({ to: "/" });
	};

	return (
		<main className="flex h-full flex-col bg-background text-label pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] in-data-desktop:overflow-x-hidden in-data-desktop:overflow-y-auto in-data-desktop:pt-16">
			<header className="mx-auto flex h-10 w-full max-w-md items-center justify-between px-6 in-data-desktop:shrink-0">
				<button
					type="button"
					onClick={() => go(index - 1)}
					className={cn(
						"text-body text-accent transition-opacity",
						index === 0 || step === "done"
							? "pointer-events-none opacity-0"
							: "opacity-100",
					)}
				>
					Back
				</button>
				<button
					type="button"
					onClick={() => go(STEPS.length - 1)}
					className={cn(
						"text-body text-label-secondary transition-opacity hover:text-label",
						index <= STEPS.indexOf("license") || step === "done"
							? "pointer-events-none opacity-0"
							: "opacity-100",
					)}
				>
					Skip
				</button>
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
						{step === "welcome" && <Welcome onNext={next} />}
						{step === "license" && (
							<License agreed={agreed} onAgree={setAgreed} onNext={next} />
						)}
						{step === "name" && <Name onNext={next} />}
						{step === "look" && <Look onNext={next} />}
						{step === "permissions" && <Permissions onNext={next} />}
						{step === "backup" && <Backup onNext={next} />}
						{step === "done" && <Done onNext={finish} />}
					</motion.section>
				</AnimatePresence>
			</div>

			<nav
				aria-label="Progress"
				className="mx-auto flex h-6 items-center justify-center gap-2 in-data-desktop:shrink-0"
			>
				{STEPS.map((name, i) => (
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
	);
}

/** The shape every step shares: content that centres itself, and the buttons pinned under it. */
function Screen({
	hero,
	title,
	subtitle,
	children,
	primary,
	secondary,
}: {
	hero?: ReactNode;
	title: string;
	subtitle?: string;
	children?: ReactNode;
	primary: {
		label: string;
		onClick: () => void;
		pending?: boolean;
		disabled?: boolean;
	};
	secondary?: { label: string; onClick: () => void };
}) {
	return (
		<>
			<div className="my-auto flex flex-col items-center gap-6 px-6 py-6 text-center in-data-desktop:shrink-0">
				{hero}
				<div className="flex flex-col gap-2">
					<h1 className="text-[32px] leading-[38px] font-bold tracking-tight text-balance">
						{title}
					</h1>
					{subtitle && (
						<Text tone="secondary" className="text-pretty whitespace-normal">
							{subtitle}
						</Text>
					)}
				</div>
				{children}
			</div>
			<div className="flex shrink-0 flex-col gap-1 px-6 pt-2">
				<Button
					variant="accent"
					size="lg"
					className="w-full"
					isPending={primary.pending}
					disabled={primary.disabled}
					onClick={primary.onClick}
				>
					{primary.label}
				</Button>
				<div className="h-11">
					{secondary && (
						<button
							type="button"
							onClick={secondary.onClick}
							className="h-full w-full text-body text-accent"
						>
							{secondary.label}
						</button>
					)}
				</div>
			</div>
		</>
	);
}

function Hero({ children }: { children: ReactNode }) {
	return (
		<motion.div
			initial={{ scale: 0.8, opacity: 0 }}
			animate={{ scale: 1, opacity: 1 }}
			transition={{ type: "spring", stiffness: 300, damping: 22, delay: 0.08 }}
			className="grid size-24 place-items-center rounded-full bg-accent-soft text-accent [&_svg]:size-11"
		>
			{children}
		</motion.div>
	);
}

function Welcome({ onNext }: { onNext: () => void }) {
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

	return (
		<Screen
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
		</Screen>
	);
}

const PROMISES = [
	"Everything you write is stored on this device. No account is needed.",
	"Nothing is sent anywhere unless you publish it, share it, or turn on sync.",
	"Deleted things wait in Recently deleted for 30 days, then they're gone for good.",
];

/** What you can count on, the license itself, and a box that has to be ticked to go on. */
function License({
	agreed,
	onAgree,
	onNext,
}: {
	agreed: boolean;
	onAgree: (agreed: boolean) => void;
	onNext: () => void;
}) {
	return (
		<Screen
			title="Your words stay yours"
			subtitle="Before you start, here is what you can count on, and the license agreement for the app."
			primary={{ label: "Continue", onClick: onNext, disabled: !agreed }}
		>
			<ul className="flex w-full list-none flex-col gap-3 p-0 text-start">
				{PROMISES.map((line) => (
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
					onCheckedChange={(on) => onAgree(on === true)}
				>
					I've read this and agree to the license agreement
				</Checkbox>
			</div>
		</Screen>
	);
}

function Name({ onNext }: { onNext: () => void }) {
	const [name, setName] = useState(preferences.get().displayName);
	const save = () => {
		setPreference("displayName", name.trim().slice(0, 40));
		onNext();
	};

	return (
		<Screen
			title="What should we call you?"
			subtitle="Your name goes on books you make and pages you publish. It stays on this device."
			primary={{ label: "Continue", onClick: save }}
			secondary={{ label: "Not now", onClick: onNext }}
		>
			<form
				className="w-full"
				onSubmit={(event) => {
					event.preventDefault();
					save();
				}}
			>
				<Input
					aria-label="Your name"
					placeholder="Your name"
					value={name}
					maxLength={40}
					autoComplete="given-name"
					onChange={(event) => setName(event.target.value)}
					className="text-center"
				/>
			</form>
		</Screen>
	);
}

const THEMES = [
	{ value: "light", label: "Light", paper: "#ffffff", ink: "#1c1c1e" },
	{ value: "dark", label: "Dark", paper: "#1c1c1e", ink: "#f2f2f7" },
	{ value: "system", label: "Auto", paper: "", ink: "" },
] as const;

function Look({ onNext }: { onNext: () => void }) {
	const { theme, setTheme } = useTheme();
	const [size, setSize] = useState<TextSize>(readTextSize);
	const current = theme ?? "system";

	return (
		<Screen
			title="Make it yours"
			subtitle="Pick how Notables looks. You can change it any time in Settings."
			primary={{ label: "Continue", onClick: onNext }}
		>
			<div className="flex w-full flex-col gap-5">
				<div className="grid grid-cols-3 gap-3">
					{THEMES.map((option) => (
						<button
							key={option.value}
							type="button"
							aria-pressed={current === option.value}
							onClick={() => setTheme(option.value)}
							className="group flex flex-col items-center gap-2"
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
												background: `linear-gradient(115deg, ${THEMES[0].paper} 50%, ${THEMES[1].paper} 50%)`,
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
						</button>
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
							setSize(next);
							applyTextSize(next);
						}}
						options={TEXT_SIZES}
					/>
				</div>
			</div>
		</Screen>
	);
}

const PERMISSIONS: ReadonlyArray<{
	kind: PermissionKind;
	icon: ReactNode;
	title: string;
	text: string;
}> = [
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
];

type Asked = PermissionState | "asking";

/** Each permission is optional and shows where it stands; one button asks for whatever is left. */
function Permissions({ onNext }: { onNext: () => void }) {
	const [states, setStates] = useState<Record<PermissionKind, Asked>>({
		microphone: "prompt",
		camera: "prompt",
		notifications: "prompt",
	});
	useEffect(() => {
		for (const { kind } of PERMISSIONS)
			void permissionState(kind).then((state) =>
				setStates((now) => ({ ...now, [kind]: state })),
			);
	}, []);

	const ask = async (kind: PermissionKind) => {
		setStates((now) => ({ ...now, [kind]: "asking" }));
		const state = await requestPermission(kind);
		if (kind === "notifications" && state === "granted")
			setPreference("reminders", true);
		setStates((now) => ({ ...now, [kind]: state }));
	};
	const left = PERMISSIONS.filter(({ kind }) => states[kind] === "prompt");
	const asking = PERMISSIONS.some(({ kind }) => states[kind] === "asking");

	return (
		<Screen
			title="Allow what you'll use"
			subtitle={`Each is optional and only asked for here. You can change them later in ${settingsPlace()}.`}
			primary={
				left.length > 0
					? {
							label: "Allow all",
							pending: asking,
							onClick: () => {
								void (async () => {
									for (const { kind } of left) await ask(kind);
								})();
							},
						}
					: { label: "Continue", onClick: onNext, pending: asking }
			}
			secondary={
				left.length > 0 ? { label: "Not now", onClick: onNext } : undefined
			}
		>
			<ul className="squircle flex w-full list-none flex-col divide-y divide-separator/30 bg-paper p-0 text-start [--squircle-radius:1rem]">
				{PERMISSIONS.map((row, i) => {
					const state = states[row.kind];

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
									onClick={() => void ask(row.kind)}
								>
									{state === "asking" ? "Asking…" : "Allow"}
								</Button>
							) : null}
						</motion.li>
					);
				})}
			</ul>
		</Screen>
	);
}

function Backup({ onNext }: { onNext: () => void }) {
	const [words, setWords] = useState<string[] | null>(null);
	const [pending, setPending] = useState(false);
	const [failed, setFailed] = useState(false);

	const show = async () => {
		setPending(true);
		setFailed(false);
		try {
			setWords(await revealRecoveryWords(false));
		} catch {
			setFailed(true);
		}
		setPending(false);
	};

	return (
		<Screen
			hero={
				!words && (
					<Hero>
						<KeyIcon />
					</Hero>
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
							onClick: () => void show(),
							pending,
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
			{failed && (
				<Text role="alert" tone="danger" size="footnote">
					The words couldn't be made just now. You can get them later in
					Settings, under Security.
				</Text>
			)}
		</Screen>
	);
}

function Done({ onNext }: { onNext: () => void }) {
	const name = preferences.get().displayName;

	return (
		<Screen
			hero={
				<Hero>
					<CheckmarkCircleIcon />
				</Hero>
			}
			title={name ? `You're all set, ${name}` : "You're all set"}
			subtitle="Your notebook is ready. Start with a note, or look around."
			primary={{ label: "Start writing", onClick: onNext }}
		/>
	);
}
