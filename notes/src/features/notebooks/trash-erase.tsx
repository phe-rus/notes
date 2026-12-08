import { TrashIcon } from "@passui/icons/trash";
import { Button } from "@passui/react/button";
import { useEffect, useState } from "react";

type Props = {
	label: string;
	name?: string;
	/** Shows the label as text (the header's Empty) instead of the icon. */
	text?: boolean;
	isPending: boolean;
	isDisabled: boolean;
	onErase: () => Promise<unknown>;
};

/** Erasing is permanent, so the first press only arms the button; a second press within 4 seconds does it. */
export function TrashErase({
	label,
	name,
	text,
	isPending,
	isDisabled,
	onErase,
}: Props) {
	const [armed, setArmed] = useState(false);
	useEffect(() => {
		if (!armed) return;
		const timer = setTimeout(() => setArmed(false), 4000);
		return () => clearTimeout(timer);
	}, [armed]);

	return (
		<Button
			type="button"
			size={armed || text ? "xs" : "icon-sm"}
			variant={armed ? "destructive" : "ghost"}
			className="shrink-0 rounded-full text-danger! max-md:min-h-11 [&_svg:not([class*='size-'])]:size-4.5"
			aria-label={
				armed
					? `Confirm: ${label} ${name ?? ""}`.trim()
					: `${label} ${name ?? ""}`.trim()
			}
			disabled={isDisabled}
			isPending={isPending}
			onClick={() => {
				if (!armed) return setArmed(true);
				setArmed(false);
				void onErase().catch(() => {});
			}}
		>
			{armed ? "Sure?" : text ? label : <TrashIcon />}
		</Button>
	);
}
