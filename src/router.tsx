import { DefaultBoundary, NotFound } from "@passui/tanstack/route-boundary"
import { RouterProvider, createRouter } from '@tanstack/react-router'
import ReactDOM from 'react-dom/client'
import { StrictMode } from 'react'
import { routeTree } from './routeTree.gen'

export function getRouter() {
  const router = createRouter({
    routeTree: routeTree,
    context: {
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
  })

  return router;
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}

const rootElement = document?.getElementById('root')
if (rootElement && !rootElement?.innerHTML) {
  const root = ReactDOM.createRoot(rootElement)

  root.render(
    <StrictMode>
      <RouterProvider router={getRouter()} />
    </StrictMode>,
  )
}