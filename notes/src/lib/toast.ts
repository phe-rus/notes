import { toast as base } from "@passui/react/toast";

/** The app's toasts are the small size; a call can still ask for another. */
const small =
	<R>(show: (input: never, options?: never) => R) =>
	(input: Parameters<typeof base>[0], options?: Parameters<typeof base>[1]) =>
		show(input as never, { size: "sm", ...options } as never);

export const toast = Object.assign(small(base), {
	success: small(base.success),
	error: small(base.error),
	info: small(base.info),
	warning: small(base.warning),
	loading: small(base.loading),
	update: base.update,
	dismiss: base.dismiss,
	promise: base.promise,
});
