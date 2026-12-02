import { type InvokeArgs, invoke, isTauri } from "@tauri-apps/api/core";

type InvokeCommandOptions<T> = {
	args?: InvokeArgs;
	fallback?: T;
};

export async function invokeCommand<T>(
	command: string,
	{ args, fallback }: InvokeCommandOptions<T> = {},
) {
	if (isTauri()) return invoke<T>(command, args);
	if (fallback !== undefined) return fallback;

	throw new Error(`"${command}" needs the desktop app`);
}
