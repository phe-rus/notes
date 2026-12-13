import { BellIcon } from "@passui/icons/bell";
import { CameraIcon } from "@passui/icons/camera";
import { CheckIcon } from "@passui/icons/check";
import { MicIcon } from "@passui/icons/mic";
import { Button } from "@passui/react/button";
import { Text } from "@passui/react/text";
import {
	useMutation,
	useQueryClient,
	useSuspenseQuery,
} from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { SetupStep } from "@/components/setup-step";
import { useIntroductionNavigation } from "@/features/onboarding/introduction";
import {
	onboardingPermissionMutationOptions,
	onboardingPermissionsQueryOptions,
} from "@/features/onboarding/onboarding";
import { type PermissionKind, settingsPlace } from "@/lib/permissions";
export const Route = createFileRoute("/_protected/introduction/permissions")({
	loader: ({ context }) =>
		context.queryClient.query({
			...onboardingPermissionsQueryOptions,
			staleTime: "static",
		}),
	component: RouteComponent,
});
function RouteComponent() {
	const { onNext } = useIntroductionNavigation();
	const client = useQueryClient();
	const { data: states } = useSuspenseQuery(onboardingPermissionsQueryOptions);
	const request = useMutation(onboardingPermissionMutationOptions(client));
	const asking = request.isPending;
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
	return (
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
				left.length > 0 ? { label: "Not now", onClick: onNext } : undefined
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
	);
}
