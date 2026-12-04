import { type InvokeArgs, invoke, isTauri } from "@tauri-apps/api/core";
import { browserCommands } from "./browser-store";

type InvokeCommandOptions<T> = {
	args?: InvokeArgs;
	fallback?: T;
};

export async function invokeCommand<T>(
	command: string,
	{ args, fallback }: InvokeCommandOptions<T> = {},
) {
	if (isTauri()) return invoke<T>(command, args);
	const browserCommand = browserCommands[command];
	if (browserCommand) return browserCommand((args ?? {}) as never) as T;
	if (fallback !== undefined) return fallback;

	throw new Error(`"${command}" needs the desktop app`);
}

/** True in the Tauri desktop app, false in a browser and on a phone, where the OS draws the window. */
export function isDesktopApp() {
	return isTauri() && !/Android|iPhone|iPad/i.test(navigator.userAgent);
}
