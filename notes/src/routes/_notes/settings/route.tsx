import { ChevronRightIcon } from "@passui/icons/chevron-right";
import { cn } from "@passui/react/cn";
import {
	createFileRoute,
	Link,
	Outlet,
	useLocation,
} from "@tanstack/react-router";
import { useProfile } from "@/features/settings/profile";
import {
	SETTINGS_GROUPS,
	SETTINGS_SECTIONS,
} from "@/features/settings/settings";
export const Route = createFileRoute("/_notes/settings")({
	staticData: { title: "Settings" },
	validateSearch: (search: Record<string, unknown>): { open?: true } =>
		search.open === true || search.open === "true" ? { open: true } : {},
	component: RouteComponent,
});

function RouteComponent() {
	const { open } = Route.useSearch();
	const pathname = useLocation({
		select: (location) => location.pathname.replace(/\/$/, ""),
	});
	const section = SETTINGS_SECTIONS.find(
		(entry) => entry.to.replace(/\/$/, "") === pathname,
	)?.id;
	const profile = useProfile();

	return (
		<div className="flex min-h-full flex-col md:flex-row">
			<aside
				className={cn(
					"shrink-0 md:relative md:w-[320px] md:after:pointer-events-none md:after:absolute md:after:inset-y-0 md:after:inset-e-0 md:after:w-px md:after:bg-linear-to-b md:after:from-transparent md:after:via-separator md:after:to-transparent",
					open && "max-md:hidden",
				)}
			>
				<nav
					aria-label="Settings"
					className="flex flex-col gap-5 px-4 pt-3 pb-10 md:sticky md:top-0 md:max-h-[calc(100dvh-3rem)] md:overflow-y-auto"
				>
					<Link
						to="/settings/account"
						search={{ open: true }}
						className="flex shrink-0 items-center gap-3 inset-group squircle border border-separator/50 bg-paper [--squircle-radius:0.875rem] max-md:[--squircle-radius:1.25rem] px-3 py-2.5 no-underline transition-colors duration-(--duration-fast) hover:bg-fill/40"
					>
						<span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-subheadline font-semibold text-on-accent">
							{profile.initial}
						</span>
						<span className="flex min-w-0 grow flex-col">
							<span className="truncate text-subheadline font-semibold text-label">
								{profile.name}
							</span>
							<span className="truncate text-caption text-label-secondary">
								On this device
							</span>
						</span>
						<ChevronRightIcon className="size-4 text-label-tertiary" />
					</Link>
					{SETTINGS_GROUPS.map(({ title, ids }) => (
						<section
							key={title}
							aria-label={title}
							className="flex flex-col gap-1.5"
						>
							<h2 className="px-3 text-caption font-medium text-label-secondary">
								{title}
							</h2>
							<div className="flex flex-col overflow-hidden inset-group squircle border border-separator/50 bg-paper [--squircle-radius:0.875rem] max-md:[--squircle-radius:1.25rem]">
								{ids.map((id) => {
									const entry = SETTINGS_SECTIONS.find(
										(item) => item.id === id,
									);
									if (!entry) return null;
									const Icon = entry.icon;
									const active = id === section;

									return (
										<Link
											key={id}
											to={entry.to}
											search={{ open: true }}
											aria-current={active ? "page" : undefined}
											className={cn(
												"relative flex min-h-11 items-center gap-2.5 px-3 py-1.5 no-underline transition-colors hover:bg-fill/50 active:bg-fill",
												"after:absolute after:inset-x-3 after:bottom-0 after:ms-9 after:h-px after:bg-separator/60 last:after:hidden",
												active && "md:bg-accent-soft md:hover:bg-accent-soft",
											)}
										>
											<span className="flex size-6.5 shrink-0 items-center justify-center rounded-lg bg-accent text-on-accent [&>svg]:size-4">
												<Icon aria-hidden />
											</span>
											<span className="min-w-0 grow truncate text-subheadline text-label">
												{entry.label}
											</span>
											<ChevronRightIcon className="size-4 text-label-tertiary" />
										</Link>
									);
								})}
							</div>
						</section>
					))}
				</nav>
			</aside>

			<div className={cn("min-w-0 grow", !open && "max-md:hidden")}>
				<div className="mx-auto flex w-full max-w-160 flex-col gap-5 px-4 pt-3 pb-24 sm:px-5">
					<Outlet />
				</div>
			</div>
		</div>
	);
}
