import { buttonVariants } from "@passui/react/button";
import {
	Empty,
	EmptyContent,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@passui/react/empty";
import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/_protected/welcome")({
	component: RouteComponent,
});

function RouteComponent() {
	return (
		<main className="grid h-dvh place-items-center bg-background">
			<Empty>
				<EmptyHeader>
					<EmptyTitle>Welcome to Notables</EmptyTitle>
					<EmptyDescription>
						Your notebook is a folder on this device. No account needed.
					</EmptyDescription>
				</EmptyHeader>
				<EmptyContent>
					<Link to="/" className={buttonVariants({ variant: "accent" })}>
						Start writing
					</Link>
				</EmptyContent>
			</Empty>
		</main>
	);
}
