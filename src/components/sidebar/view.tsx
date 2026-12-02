import { PropsWithChildren, useMemo } from "react"
import { cn } from '@passui/react/cn'
import { NoteIcon } from "@passui/icons/note"
import { Avatar, AvatarFallback, AvatarImage, Button, useIsMobile } from "@passui/react"
import { SidebarIcon, TimeIcon, SettingsIcon, BookIcon, InfoIcon, MoneyIcon } from "@passui/icons"
import { Link } from "@tanstack/react-router"

type SidebarViewProps = PropsWithChildren

export function SidebarView({
    children
}: SidebarViewProps) {
    const isMobile = useIsMobile()
    const itemsList = useMemo(() => {
        return [
            {
                label: 'Artifacts',
                items: [
                    { label: 'All notes', icon: NoteIcon, count: 32 },
                    { label: 'Books', icon: BookIcon, count: 10 },
                    { label: 'Notes', icon: NoteIcon, count: 2 },
                    { label: 'Budgets', icon: MoneyIcon, count: 20 }
                ]
            },
            {
                label: 'Recent accessed',
                items: [
                    { label: 'The evolution of technology', icon: null, timestamp: 1701132000 },
                    { label: 'AI in finance', icon: null, timestamp: 1701132000 },
                    { label: 'Future of payments', icon: null, timestamp: 1701132000 }
                ]
            }
        ]
    }, [])

    return (
        <div className="flex h-screen bg-background">
            <aside
                className={cn(
                    "relative flex flex-col w-72 group/side",
                    isMobile ? 'translate-x-100 hidden' : 'translate-x-0',
                    'select-none'
                )}
            >
                <div className={cn(
                    "flex flex-col p-3 justify-between",
                    'h-dvh'
                )}>
                    <header className="flex flex-col gap-3">
                        <div className="flex items-center justify-between gap-2">
                            <h1 className="text-2xl font-black">Notables</h1>
                            <Button variant='ghost' size='icon-xs'>
                                <SidebarIcon />
                            </Button>
                        </div>

                        <nav className="flex flex-col gap-5">
                            {itemsList.map(({ items, label }, index) => {
                                return (
                                    <div key={index} className='flex flex-col gap-2'>
                                        <h2 className="font-bold px-1">{label}</h2>
                                        <nav className="flex flex-col gap-px">
                                            {items.map((ls, inx) => {
                                                return (
                                                    <Link
                                                        to='/'
                                                        activeOptions={{
                                                            exact: true
                                                        }}
                                                        key={inx}
                                                        className={cn(
                                                            'flex items-center justify-start hover:cursor-pointer',
                                                            'rounded-lg px-1 py-1 hover:bg-accent-soft',
                                                            'hover:text-accent-foreground hover:glass-pane'
                                                        )}
                                                    >
                                                        <div className="flex items-center gap-1">
                                                            {ls.icon ? (
                                                                <ls.icon className='size-4' />
                                                            ) : <TimeIcon className='size-4' />}
                                                            <span className='text-sm font-sans!'>{ls.label}</span>
                                                        </div>

                                                        {'count' in ls ? (
                                                            <span className="text-xs font-light ml-auto">
                                                                {ls.count}
                                                            </span>
                                                        ) : <span className="text-xs font-light ml-auto">
                                                            1m
                                                        </span>}
                                                    </Link>
                                                )
                                            })}
                                        </nav>
                                    </div>
                                )
                            })}
                        </nav>
                    </header>

                    <footer className="flex flex-col">
                        <span className={cn(
                            'flex items-center justify-start hover:cursor-pointer',
                            'rounded-lg px-1 py-1 hover:bg-accent-soft',
                            'hover:text-accent-foreground hover:glass-pane'
                        )}>
                            <div className="flex items-center gap-1">
                                <SettingsIcon className="size-4" />
                                <span className='text-sm font-sans!'>Settings</span>
                            </div>
                        </span>
                        <span className={cn(
                            'flex items-center justify-start hover:cursor-pointer',
                            'rounded-lg px-1 py-1 hover:bg-accent-soft',
                            'hover:text-accent-foreground hover:glass-pane'
                        )}>
                            <div className="flex items-center gap-1">
                                <InfoIcon className="size-4" />
                                <span className='text-sm font-sans!'>About</span>
                            </div>
                        </span>

                        <span className={cn(
                            'flex items-center justify-start hover:cursor-pointer',
                            'rounded-lg px-1 py-1 bg-accent-soft',
                            'text-accent-foreground hover:glass-pane'
                        )}>
                            <div className="flex items-center gap-1">
                                <Avatar className="size-4!">
                                    <AvatarImage src="/vite.svg" />
                                    <AvatarFallback>Nt</AvatarFallback>
                                </Avatar>
                                <span className='text-sm font-sans!'>example user</span>
                            </div>
                        </span>
                    </footer>
                </div>

                <span
                    id="indicator"
                    className={cn(
                        'absolute inset-y-[50%] flex my-auto h-[5%] w-1',
                        'bg-accent rounded-full z-10 right-0',
                        'shadow-md hover:shadow-2xl cursor-pointer',
                        'hover:cursor-e-resize hidden group-hover/side:block',
                        'transition-all'
                    )}
                />
            </aside>

            <main
                id='surface'
                className={cn(
                    "flex-1 bg-glass-rim backdrop-blur rounded-md m-1.5",
                    "z-30 shadow-sm"
                )}
            >
                {children}
            </main>
        </div>
    )
}