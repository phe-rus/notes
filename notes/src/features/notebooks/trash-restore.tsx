import { Button } from "@passui/react/button";
import type { MouseEvent } from "react";

type Props = {
	name: string;
	isPending: boolean;
	isDisabled: boolean;
	onRestore: () => Promise<unknown>;
};

/** Keep keyboard focus in the list when a restored row disappears. */
export function TrashRestore({
	name,
	isPending,
	isDisabled,
	onRestore,
}: Props) {
	const onClick = async (event: MouseEvent<HTMLButtonElement>) => {
		const row = event.currentTarget.closest("li");
		const next =
			row?.nextElementSibling?.querySelector("button") ??
			row?.previousElementSibling?.querySelector("button");
		const section = row?.closest("section");
		try {
			await onRestore();
			requestAnimationFrame(() => {
				if (document.activeElement !== document.body) return;
				if (next?.isConnected) next.focus();
				else if (section?.isConnected) section.focus();
			});
		} catch {
			// The page keeps the row and shows the mutation's error.
		}
	};

	return (
		<Button
			type="button"
			size="sm"
			variant="secondary"
			className="shrink-0 max-md:min-h-11"
			aria-label={`Restore ${name}`}
			disabled={isDisabled}
			isPending={isPending}
			onClick={onClick}
		>
			Restore
		</Button>
	);
}
