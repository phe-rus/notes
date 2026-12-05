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

/** A tag's pill: soft fill and deeper text in its own hue (set as `--tag-hue`), flat, with a faint shadow. */
export const TAG_PILL =
	"[--tag-hue:20] bg-[oklch(0.94_0.045_var(--tag-hue))]! text-[oklch(0.42_0.13_var(--tag-hue))]! shadow-[0_1px_1.5px_oklch(0.4_0.1_var(--tag-hue)/0.14)] dark:bg-[oklch(0.32_0.055_var(--tag-hue))]! dark:text-[oklch(0.86_0.1_var(--tag-hue))]!";
