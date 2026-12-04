import { Button } from "@passui/react/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@passui/react/tooltip";
import type { ComponentProps } from "react";

type Props = Omit<
	ComponentProps<typeof Button>,
	"variant" | "size" | "aria-label"
> & {
	/** What it does. It is the tooltip and the accessible name, since there is no text. */
	label: string;
};

/** A ghost icon `Button` that names itself in a tooltip, the one way icon-only actions look. */
export function IconButton({ label, ...props }: Props) {
	return (
		<Tooltip>
			<TooltipTrigger
				render={
					<Button
						variant="ghost"
						size="icon-sm"
						aria-label={label}
						{...props}
					/>
				}
			/>
			<TooltipContent>{label}</TooltipContent>
		</Tooltip>
	);
}
