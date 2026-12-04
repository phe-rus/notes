import { Button } from "@passui/react/button";
import { Input } from "@passui/react/input";
import { Text } from "@passui/react/text";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_protected/unlock")({
	staticData: { title: "Unlock" },
	component: RouteComponent,
});

function RouteComponent() {
	const navigate = Route.useNavigate();

	return (
		<main className="grid h-dvh place-items-center bg-background px-4">
			<form
				className="grid w-full max-w-sm gap-4"
				onSubmit={(event) => {
					event.preventDefault();
					// The passcode check arrives with the security layer (spec 0003).
					void navigate({ to: "/" });
				}}
			>
				<Text as="h1" size="title2" weight="semibold">
					Unlock your notebook
				</Text>
				<Input
					type="password"
					aria-label="Passcode"
					placeholder="Passcode"
					autoComplete="current-password"
					autoFocus
				/>
				<Button type="submit" variant="accent">
					Unlock
				</Button>
			</form>
		</main>
	);
}
