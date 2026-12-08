const SAFE_PROTOCOLS = new Set(["http:", "https:", "mailto:", "tel:"]);

/** Shared by nodes and tools without importing the node registry back into itself. */
export function sanitizeUrl(input: string): string | null {
	const value = input.trim();
	if (!value) return null;
	const withScheme = /^[a-z][a-z\d+.-]*:/i.test(value)
		? value
		: `https://${value}`;
	try {
		const url = new URL(withScheme);
		return SAFE_PROTOCOLS.has(url.protocol) ? url.href : null;
	} catch {
		return null;
	}
}
