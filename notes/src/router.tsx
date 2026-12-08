import { DefaultBoundary, NotFound } from "@passui/tanstack/route-boundary";
import { createRouter, RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import ReactDOM from "react-dom/client";
import { QueryProvider } from "@/components/query-provider";
import { watchPageOrigin } from "@/lib/page-transition";
import { getContext } from "@/lib/query-client";
import { watchWindow } from "@/lib/window";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
	const queryClient = getContext();

	const router = createRouter({
		routeTree: routeTree,
		context: {
			queryClient: queryClient,
		},
		// Keep route options stable; only classify the pending navigation.
		defaultViewTransition:
			typeof window !== "undefined"
				? {
						types: ({ fromLocation, toLocation }) => {
							if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
								return false;
							const from = fromLocation?.pathname ?? "/";
							const to = toLocation.pathname;
							if (from === to) return false;
							if (from.startsWith("/settings/") || to.startsWith("/settings/"))
								return ["settings-nav"];
							if (to.startsWith("/note/") && !from.startsWith("/note/"))
								return ["page-forward"];
							if (from.startsWith("/note/") && !to.startsWith("/note/"))
								return ["page-back"];
							return ["page-swap"];
						},
					}
				: false,

		defaultPreload: "intent",
		defaultPreloadStaleTime: 0,
		defaultStaleTime: 60_000,
		defaultPendingMs: 1000,
		defaultPendingMinMs: 0,
		scrollRestoration: true,
		defaultStaleReloadMode: "background",
		scrollRestorationBehavior: "instant",
		rewrite: {}, // local rewrite
		getScrollRestorationKey: (location) => location.pathname,
		defaultErrorComponent: DefaultBoundary,
		defaultNotFoundComponent: () => <NotFound />,
		Wrap: ({ children }) => (
			<QueryProvider queryClient={queryClient}>{children}</QueryProvider>
		),
	});

	return router;
}

declare module "@tanstack/react-router" {
	interface Register {
		router: ReturnType<typeof getRouter>;
	}

	/** `title` is what the page header says when a route has no note open. */
	interface StaticDataRouteOption {
		title?: string;
		/** The route shows the note list column beside its page. */
		list?: boolean;
	}
}

const rootElement = document?.getElementById("root");
if (rootElement && !rootElement?.innerHTML) {
	const root = ReactDOM.createRoot(rootElement);
	void watchWindow();
	watchPageOrigin();

	root.render(
		<StrictMode>
			<RouterProvider router={getRouter()} />
		</StrictMode>,
	);
}
