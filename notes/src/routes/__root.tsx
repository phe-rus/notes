import { ThemeProvider } from "@passui/react/appearance";
import { cn } from "@passui/react/cn";
import { Toaster } from "@passui/react/toast";
import type { QueryClient } from "@tanstack/react-query";
import {
	createRootRouteWithContext,
	HeadContent,
	Outlet,
} from "@tanstack/react-router";
import { MotionConfig } from "motion/react";
import { useAppearanceBoot } from "@/features/settings/appearance-boot";
import tailwindcss from "@/globals.css?url";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()(
	{
		head: () => {
			return {
				meta: [{ title: "Notables - your digital notebook" }],
				styles: [{ rel: "stylesheet", href: tailwindcss }],
			};
		},
		component: RootComponent,
	},
);

function RootComponent() {
	useAppearanceBoot();

	return (
		<>
			<HeadContent />
			<ThemeProvider
				attribute={["class", "data-theme"]}
				defaultTheme="system"
				enableSystem
			>
				<MotionConfig reducedMotion="user">
					<Outlet />
				</MotionConfig>
				<Toaster
					className={cn(
						"app-toaster inset-x-auto right-5 top-[calc(100dvh-4.25rem)]",
						"w-105 max-w-[calc(100vw-2.5rem)] px-0",
					)}
				/>
			</ThemeProvider>
		</>
	);
}
