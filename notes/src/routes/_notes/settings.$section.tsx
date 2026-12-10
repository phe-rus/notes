import { ChevronRightIcon } from "@passui/icons/chevron-right";
import { cn } from "@passui/react/cn";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Appearance } from "@/features/settings/appearance";
import { General } from "@/features/settings/general";
import { Language } from "@/features/settings/language";
import { Reading } from "@/features/settings/reading";
import { Security } from "@/features/settings/security";
import {
	isSettingsSection,
	SETTINGS_SECTIONS,
} from "@/features/settings/settings";

/** The sections under the old list's group headings. */
const GROUPS = [
	{ title: "Devices & Sharing", ids: ["sync"] },
	{ title: "Personalization", ids: ["appearance", "language", "reading"] },
	{ title: "App & Privacy", ids: ["general", "security"] },
] as const;

export const Route = createFileRoute("/_notes/settings/$section")({
	staticData: { title: "Settings" },
	beforeLoad: ({ params }) => {
		if (!isSettingsSection(params.section)) throw notFound();
	},
	component: RouteComponent,
});

/**
 * Settings as the board draws it: the sections down the left, each with its
 * icon in an accent tile, and the open one on the right under a large title.
 * On a narrow window the list becomes a strip above the page.
 */
function RouteComponent() {
	const { section } = Route.useParams();
	const current = SETTINGS_SECTIONS.find(({ id }) => id === section);

	return (
		<div className="flex min-h-full flex-col md:flex-row">
			<aside className="shrink-0 md:relative md:w-[320px] md:after:pointer-events-none md:after:absolute md:after:inset-y-0 md:after:end-0 md:after:w-px md:after:bg-linear-to-b md:after:from-transparent md:after:via-separator md:after:to-transparent">
				<nav
					aria-label="Settings"
					className="flex flex-col gap-5 px-4 pt-3 pb-10 md:sticky md:top-0 md:max-h-[calc(100dvh-3rem)] md:overflow-y-auto"
				>
					<Link
						to="/settings/$section"
						params={{ section: "general" }}
						className="flex items-center gap-3 inset-group squircle border border-separator/50 bg-paper [--squircle-radius:0.875rem] px-3 py-2.5 no-underline transition-colors duration-(--duration-fast) hover:bg-fill/40"
					>
						<span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-subheadline font-semibold text-on-accent">
							L
						</span>
						<span className="flex min-w-0 grow flex-col">
							<span className="truncate text-subheadline font-semibold text-label">
								Local
							</span>
							<span className="truncate text-caption text-label-secondary">
								No account
							</span>
						</span>
						<ChevronRightIcon className="size-4 text-label-tertiary" />
					</Link>
					{GROUPS.map(({ title, ids }) => (
						<section
							key={title}
							aria-label={title}
							className="flex flex-col gap-1.5"
						>
							<h2 className="px-3 text-caption font-medium text-label-secondary">
								{title}
							</h2>
							<div className="flex flex-col overflow-hidden inset-group squircle border border-separator/50 bg-paper [--squircle-radius:0.875rem]">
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
											to="/settings/$section"
											params={{ section: id }}
											aria-current={active ? "page" : undefined}
											className={cn(
												"relative flex min-h-11 items-center gap-2.5 px-3 py-1.5 no-underline transition-colors hover:bg-fill/50 active:bg-fill",
												"after:absolute after:inset-x-3 after:bottom-0 after:ms-9 after:h-px after:bg-separator/60 last:after:hidden",
												active && "bg-accent-soft hover:bg-accent-soft",
											)}
										>
											<span className="flex size-[26px] shrink-0 items-center justify-center rounded-lg bg-accent text-on-accent [&>svg]:size-4">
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

			<div className="min-w-0 grow">
				<div className="mx-auto flex w-full max-w-[640px] flex-col gap-5 px-4 pt-3 pb-24 sm:px-5">
					<h2 className="px-1 text-title3 font-semibold">{current?.label}</h2>
					{section === "appearance" && <Appearance />}
					{section === "language" && <Language />}
					{section === "reading" && <Reading />}
					{section === "security" && <Security />}
					{section === "general" && <General />}
					{section !== "appearance" &&
						section !== "language" &&
						section !== "reading" &&
						section !== "general" &&
						section !== "security" && (
							<Empty>
								<EmptyHeader>
									<EmptyTitle>Your notebook stays on this device</EmptyTitle>
									<EmptyDescription>
										Sync between your devices comes with an account. Until then
										nothing leaves this device, and your notebook is a plain
										folder you can copy or back up yourself.
									</EmptyDescription>
								</EmptyHeader>
							</Empty>
						)}
				</div>
			</div>
		</div>
	);
}
