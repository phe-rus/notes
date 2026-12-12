import { Text } from "@passui/react/text";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
	return (
		<main className="mx-auto grid min-h-dvh max-w-2xl content-center gap-4 px-6">
			<Text as="h1" size="large-title" weight="bold">
				Notables
			</Text>
			<Text tone="secondary">
				Notes that stay yours. Write on your own devices, keep them sealed,
				and publish a book when you want to.
			</Text>
		</main>
	);
}
