import { ThemeProvider } from "@passui/react/appearance";
import { Toaster } from "@passui/react/toast";
import type { QueryClient } from "@tanstack/react-query";
import {
	createRootRouteWithContext,
	HeadContent,
	Outlet,
} from "@tanstack/react-router";
import { MotionConfig } from "motion/react";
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
				<Toaster />
			</ThemeProvider>
		</>
	);
}
