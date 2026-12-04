import { buttonVariants } from "@passui/react/button";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Appearance } from "@/features/settings/appearance";
import { Language } from "@/features/settings/language";
import {
	isSettingsSection,
	SETTINGS_SECTIONS,
} from "@/features/settings/settings";

export const Route = createFileRoute("/_notes/settings/$section")({
	staticData: { title: "Settings" },
	beforeLoad: ({ params }) => {
		if (!isSettingsSection(params.section)) throw notFound();
	},
	component: RouteComponent,
});

function RouteComponent() {
	const { section } = Route.useParams();

	return (
		<main className="grid gap-4 p-4">
			<nav aria-label="Settings" className="flex flex-wrap gap-1">
				{SETTINGS_SECTIONS.map(({ id, label, icon: Icon }) => (
					<Link
						key={id}
						to="/settings/$section"
						params={{ section: id }}
						className={buttonVariants({ variant: "ghost", size: "sm" })}
						activeProps={{
							className: buttonVariants({ variant: "secondary", size: "sm" }),
						}}
					>
						<Icon aria-hidden />
						{label}
					</Link>
				))}
			</nav>

			{section === "appearance" && <Appearance />}
			{section === "language" && <Language />}
			{section !== "appearance" && section !== "language" && (
				<Empty>
					<EmptyHeader>
						<EmptyTitle>Nothing to set here yet</EmptyTitle>
						<EmptyDescription>
							These settings arrive with the notebook folder and sync.
						</EmptyDescription>
					</EmptyHeader>
				</Empty>
			)}
		</main>
	);
}
