import { Button, buttonVariants } from "@passui/react/button";
import { cn } from "@passui/react/cn";
import type { ComponentProps } from "react";

/** Grows on a phone, where a fingertip needs more room than a pointer. */
const touch = "max-md:size-9";

/** Classes for a trigger that is not a plain button, such as a menu trigger. */
export const iconButtonClass = cn(
	buttonVariants({ variant: "ghost", size: "icon-xs" }),
	touch,
);

type Props = Omit<
	ComponentProps<typeof Button>,
	"variant" | "size" | "aria-label"
> & {
	/** What it does, read by screen readers. Required because there is no text. */
	label: string;
};

/** A small square button with only an icon. One look for every toolbar and row action. */
export function IconButton({ label, className, ...props }: Props) {
	return (
		<Button
			variant="ghost"
			size="icon-xs"
			aria-label={label}
			className={cn(touch, className)}
			{...props}
		/>
	);
}
