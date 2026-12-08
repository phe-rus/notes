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

	router.subscribe("onBeforeNavigate", () => {
		router.update({
			context: {
				queryClient: queryClient,
			},
			// Only the page rectangle moves (it carries `view-transition-name:
			// app-content`); the window, sidebar and its root snapshot stay still, so
			// nothing flashes in the transparent desktop window.
			defaultViewTransition:
				typeof window !== "undefined" &&
				!window.matchMedia("(prefers-reduced-motion: reduce)").matches
					? {
							types: ({ fromLocation, toLocation }) => {
								const from = fromLocation?.pathname ?? "/";
								const to = toLocation.pathname;
								if (from === to) return false;
								const opening =
									to.startsWith("/note/") && !from.startsWith("/note/");
								const closing =
									from.startsWith("/note/") && !to.startsWith("/note/");
								return [
									opening
										? "page-forward"
										: closing
											? "page-back"
											: "page-swap",
								];
							},
						}
					: false,
		});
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
