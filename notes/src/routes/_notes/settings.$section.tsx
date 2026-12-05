import { buttonVariants } from "@passui/react/button";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { Layout } from "@passui/react/layout";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Appearance } from "@/features/settings/appearance";
import { Language } from "@/features/settings/language";
import { Security } from "@/features/settings/security";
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
		<Layout
			heading={<Layout.Heading title="Settings" size="compact" />}
			className="px-4 py-2"
		>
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
			{section === "security" && <Security />}
			{section !== "appearance" &&
				section !== "language" &&
				section !== "security" && (
					<Empty>
						<EmptyHeader>
							<EmptyTitle>Nothing to set here yet</EmptyTitle>
							<EmptyDescription>
								These settings arrive with the notebook folder and sync.
							</EmptyDescription>
						</EmptyHeader>
					</Empty>
				)}
		</Layout>
	);
}
