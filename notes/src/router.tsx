import { DefaultBoundary, NotFound } from "@passui/tanstack/route-boundary";
import { createRouter, RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import ReactDOM from "react-dom/client";
import { LaunchScreen } from "@/components/launch-screen";
import { QueryProvider } from "@/components/query-provider";
import { homeSearchSchema } from "@/features/notebooks/home";
import { warmNotebookItem } from "@/features/notebooks/item";
import { watchPageOrigin } from "@/lib/page-transition";
import { getContext } from "@/lib/query-client";
import { lockZoom, watchWindow } from "@/lib/window";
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
		defaultPendingComponent: LaunchScreen,
		scrollRestoration: true,
		defaultStaleReloadMode: "background",
		scrollRestorationBehavior: "instant",
		getScrollRestorationKey: (location) =>
			location.pathname === "/" &&
			homeSearchSchema.parse(location.search).view === "all"
				? "/?view=all"
				: location.pathname,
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
if (rootElement) {
	const root = ReactDOM.createRoot(rootElement);
	lockZoom();
	void watchWindow();
	watchPageOrigin((id) => {
		void warmNotebookItem(getContext(), id);
	});

	root.render(
		<StrictMode>
			<RouterProvider router={getRouter()} />
		</StrictMode>,
	);
}
