import type { PropsWithChildren } from "react";
import { WindowControls } from "./window-controls";
import { WindowFrame } from "./window-frame";

/** Setup and recovery still need controls when the native title bar is hidden. */
export function SetupFrame({ children }: PropsWithChildren) {
	return (
		<WindowFrame>
			<div className="relative flex h-full min-w-0 flex-1 flex-col bg-background text-label">
				<header
					data-tauri-drag-region
					className="absolute inset-x-0 top-0 z-20 hidden h-12 items-center px-2 in-data-desktop:flex"
				>
					<WindowControls />
				</header>
				<div className="min-h-0 flex-1">{children}</div>
			</div>
		</WindowFrame>
	);
}
