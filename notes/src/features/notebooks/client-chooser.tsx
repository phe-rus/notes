import { Button } from "@passui/react/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from "@passui/react/dialog";
import { Text } from "@passui/react/text";
import { useSelector } from "@tanstack/react-store";
import { preferences } from "@/features/settings/preferences";
import { clientRequest } from "./business";

/** Asks who a new invoice or receipt is for, from the clients saved in Settings → Business. */
export function ClientChooser() {
	const request = useSelector(clientRequest);
	const { clients } = useSelector(preferences);
	if (!request) return null;

	return (
		<Dialog open onOpenChange={({ open }) => !open && request.resolve(null)}>
			<DialogContent className="max-w-sm">
				<DialogTitle>Who is this for?</DialogTitle>
				<DialogDescription>
					Their name goes on the document. You can still change it there.
				</DialogDescription>
				<div className="mt-2 flex max-h-72 flex-col gap-1 overflow-y-auto">
					{clients.map((client) => (
						<Button
							key={client.id}
							variant="ghost"
							className="h-auto justify-start py-2 text-start"
							onClick={() => request.resolve(client)}
						>
							<span className="flex min-w-0 flex-col">
								<span className="truncate">{client.name}</span>
								{client.details && (
									<Text as="span" size="caption" tone="secondary" truncate>
										{client.details}
									</Text>
								)}
							</span>
						</Button>
					))}
				</div>
				<Button
					variant="ghost"
					className="mt-1 text-label-secondary"
					onClick={() => request.resolve(null)}
				>
					No one in particular
				</Button>
			</DialogContent>
		</Dialog>
	);
}
