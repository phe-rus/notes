/**
 * A tag's colour is chosen by its name, so it looks random across tags but is
 * the same every time, on every screen, with nothing stored. The golden angle
 * keeps neighbouring hashes far apart on the colour wheel.
 */
export function tagHue(tag: string): number {
	let hash = 0;
	for (const char of tag.toLowerCase().replace(/^#/, "")) {
		hash = (hash * 31 + (char.codePointAt(0) ?? 0)) >>> 0;
	}

	return Math.round((hash * 137.508) % 360);
}
