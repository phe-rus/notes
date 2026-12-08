import { Button } from "@passui/react/button";
import { useEffect, useState } from "react";

type Props = {
	label: string;
	name?: string;
	isPending: boolean;
	isDisabled: boolean;
	onErase: () => Promise<unknown>;
};

/** Erasing is permanent, so the first press only arms the button; a second press within 4 seconds does it. */
export function TrashErase({
	label,
	name,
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
			size="sm"
			variant="secondary"
			className="shrink-0 text-danger! max-md:min-h-11"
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
			{armed ? "Sure?" : label}
		</Button>
	);
}
