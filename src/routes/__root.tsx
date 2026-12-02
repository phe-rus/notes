import { createRootRouteWithContext, HeadContent, Outlet } from '@tanstack/react-router'
import { ThemeProvider } from '@passui/react/appearance'
import tailwindcss from "@/globals.css?url"

export const Route = createRootRouteWithContext()({
    head: () => {
        return {
            meta: [
                { title: 'Notables - your digital notebook' }
            ],
            styles: [
                { rel: 'stylesheet', href: tailwindcss }
            ]
        }
    },
    component: RootComponents
})

function RootComponents() {
    return (
        <>
            <HeadContent />
            <ThemeProvider
                attribute={["class", "data-theme"]}
                defaultTheme="system"
                enableSystem
            >
                <Outlet />
            </ThemeProvider>
        </>
    )
}