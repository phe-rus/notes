import { cn } from "@passui/react/cn";
import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";

const dot = cn(
	"size-3 rounded-full border-[0.5px] border-separator outline-none",
	"focus-visible:ring-2 focus-visible:ring-accent/70",
);

/**
 * Close, minimize and maximize as the three dots at the start of the header,
 * as in the design, because the native title bar is off. Desktop app only.
 */
export function WindowControls() {
	if (!isTauri()) return null;
	const window = getCurrentWindow();

	return (
		<fieldset
			aria-label="Window controls"
			className={cn("flex items-center gap-2 ps-1.5 pe-2.5 max-md:hidden")}
		>
			<button
				type="button"
				aria-label="Close"
				onClick={() => window.close()}
				className={cn(dot, "bg-danger")}
			/>
			<button
				type="button"
				aria-label="Minimize"
				onClick={() => window.minimize()}
				className={cn(dot, "bg-warning")}
			/>
			<button
				type="button"
				aria-label="Maximize"
				onClick={() => window.toggleMaximize()}
				className={cn(dot, "bg-success")}
			/>
		</fieldset>
	);
}
