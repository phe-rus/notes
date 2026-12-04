import { DefaultBoundary, NotFound } from "@passui/tanstack/route-boundary";
import { createRouter, RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import ReactDOM from "react-dom/client";
import { QueryProvider } from "@/components/query-provider";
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
		defaultStaleReloadMode: "background",
		defaultPendingMs: 1000,
		defaultPendingMinMs: 0,
		scrollRestoration: true,
		defaultErrorComponent: DefaultBoundary,
		defaultNotFoundComponent: () => <NotFound />,
		Wrap: ({ children }) => (
			<QueryProvider queryClient={queryClient}>{children}</QueryProvider>
		),
	});

	router.subscribe("onBeforeNavigate", () => {
		router.update({
			context: { queryClient },
			defaultViewTransition:
				typeof window !== "undefined" &&
				!window.matchMedia("(prefers-reduced-motion: reduce)").matches,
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

	root.render(
		<StrictMode>
			<RouterProvider router={getRouter()} />
		</StrictMode>,
	);
}
