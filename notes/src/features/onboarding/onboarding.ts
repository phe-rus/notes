import {
	mutationOptions,
	type QueryClient,
	queryOptions,
} from "@tanstack/react-query";
import { createAtom } from "@tanstack/react-store";
import { z } from "zod";
import { revealRecoveryWords } from "@/features/security/status";
import {
	applyTextSize,
	readTextSize,
	type TextSize,
} from "@/features/settings/appearance-boot";
import { preferences, setPreference } from "@/features/settings/preferences";
import {
	type PermissionKind,
	type PermissionState,
	permissionState,
	requestPermission,
} from "@/lib/permissions";

const ONBOARDED_KEY = "notables:onboarded";
const LICENCE_KEY = "notables:license";

export const ONBOARDING_STEPS = [
	"welcome",
	"license",
	"name",
	"look",
	"permissions",
	"backup",
	"done",
] as const;

type OnboardingState = {
	agreed: boolean;
	name: string;
	size: TextSize;
};

type PermissionStates = Record<PermissionKind, PermissionState>;

export const onboardingSearchSchema = z.object({
	step: z.enum(ONBOARDING_STEPS).optional().catch(undefined),
	direction: z.enum(["forward", "back"]).optional().catch(undefined),
});

export const onboardingState = createAtom<OnboardingState>(initialState());

export const onboardingPermissionsQueryOptions = queryOptions({
	queryKey: ["onboarding", "permissions"],
	networkMode: "always",
	retry: false,
	queryFn: async () => {
		const [microphone, camera, notifications] = await Promise.all([
			permissionState("microphone"),
			permissionState("camera"),
			permissionState("notifications"),
		]);
		return { microphone, camera, notifications };
	},
});

export const onboardingRecoveryMutationOptions = mutationOptions({
	mutationFn: () => revealRecoveryWords(false),
	networkMode: "always",
	gcTime: 0,
	retry: false,
});

export function onboarded() {
	try {
		return localStorage.getItem(ONBOARDED_KEY) === "1";
	} catch {
		return true;
	}
}

export function resetOnboarding() {
	onboardingState.set(initialState());
}

export function updateOnboarding(changes: Partial<OnboardingState>) {
	onboardingState.set((state) => ({ ...state, ...changes }));
}

export function setOnboardingTextSize(size: TextSize) {
	applyTextSize(size);
	updateOnboarding({ size });
}

export function saveOnboardingName() {
	setPreference("displayName", onboardingState.get().name.trim().slice(0, 40));
}

export function completeOnboarding() {
	try {
		localStorage.setItem(LICENCE_KEY, "agreement-2026");
		localStorage.setItem(ONBOARDED_KEY, "1");
	} catch {
		// Setup is shown again next time if storage is unavailable.
	}
}

export function onboardingPermissionMutationOptions(client: QueryClient) {
	return mutationOptions({
		networkMode: "always",
		retry: false,
		mutationFn: async (kinds: PermissionKind[]) => {
			// Keep the initial status read from overwriting a permission just granted.
			await client.cancelQueries(onboardingPermissionsQueryOptions);
			for (const kind of kinds) {
				const state = await requestPermission(kind);
				if (kind === "notifications" && state === "granted")
					setPreference("reminders", true);
				client.setQueryData(
					onboardingPermissionsQueryOptions.queryKey,
					(current): PermissionStates => ({
						microphone: "prompt",
						camera: "prompt",
						notifications: "prompt",
						...current,
						[kind]: state,
					}),
				);
			}
		},
	});
}

function initialState(): OnboardingState {
	let size: TextSize = "medium";
	try {
		size = readTextSize();
	} catch {
		// Setup must still open when this device's storage is unavailable.
	}
	return {
		agreed: false,
		name: preferences.get().displayName,
		size,
	};
}
