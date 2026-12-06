import { CloseIcon, FullScreenIcon, MinusIcon } from "@passui/icons";
import { Button } from "@passui/react/button";
import { cn } from "@passui/react/cn";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { isDesktopApp } from "@/lib/platform";

const dot = cn(
	"size-3 rounded-full border-[0.5px] border-separator outline-none",
	"focus-visible:ring-2 focus-visible:ring-accent/70",
);

/**
 * Close, minimize and maximize as the three dots at the start of the header,
 * as in the design, because the native title bar is off. Desktop app only, at every window size.
 */
type Props = { className?: string };

export function WindowControls({ className }: Props) {
	if (!isDesktopApp()) return null;
	const window = getCurrentWindow();

	return (
		<fieldset
			aria-label="Window controls"
			className={cn("flex items-center gap-1 ps-1.5 pe-2.5", className)}
		>
			<Button
				type="button"
				aria-label="Close"
				size="icon-xs"
				variant="accent"
				onClick={() => window.close()}
				className={cn(
					"size-4! [&_svg]:size-2! bg-destructive!",
					"border-destructive! shadow-destructive!",
					"text-destructive-foreground! ring-destructive",
				)}
			>
				<CloseIcon />
			</Button>
			<Button
				type="button"
				aria-label="Maximize"
				variant="accent"
				size="icon-xs"
				onClick={() => window.toggleMaximize()}
				className={cn(
					"size-4! [&_svg]:size-2! bg-primary!",
					"border-primary! shadow-primary!",
					"text-primary-foreground! ring-primary",
				)}
			>
				<FullScreenIcon />
			</Button>
			<Button
				type="button"
				aria-label="Minimize"
				variant="accent"
				size="icon-xs"
				onClick={() => window.minimize()}
				className={cn(
					"size-4! [&_svg]:size-2! bg-accent/85!",
					"border-accent/85! shadow-accent/85!",
					"text-accent-foreground! ring-accent",
				)}
			>
				<MinusIcon />
			</Button>
		</fieldset>
	);
}
