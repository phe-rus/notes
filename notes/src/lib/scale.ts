import type { ButtonProps } from "@passui/react/button";
import type { ToggleProps } from "@passui/react/toggle";
import { useMediaQuery } from "@passui/react/use-media-query";

/**
 * Where a control sits decides its size (spec 0006): inline in content, in a
 * floating tool bar, or on an open canvas. The pointer decides the rest.
 * Written out in full so Tailwind sees every class.
 */
export type Tier = "inline" | "tool" | "canvas";

export interface Scale {
	/** For icon buttons. */
	icon: NonNullable<ButtonProps["size"]>;
	/** For buttons with words. */
	text: NonNullable<ButtonProps["size"]>;
	/** For toggles and toggle groups. */
	toggle: NonNullable<ToggleProps["size"]>;
	/** Sizes every icon inside it and draws it with a round, steady stroke. */
	glyph: string;
}

const small = "[&_svg:not([class*='size-'])]:size-4 [&_svg]:stroke-2" as const;
const medium =
	"[&_svg:not([class*='size-'])]:size-4.5 [&_svg]:stroke-2" as const;
const large = "[&_svg:not([class*='size-'])]:size-5 [&_svg]:stroke-2" as const;

const tool = {
	icon: "icon-sm",
	text: "sm",
	toggle: "sm",
	glyph: medium,
} as const;
const touch = {
	icon: "icon-lg",
	text: "lg",
	toggle: "lg",
	glyph: large,
} as const;

const scales = {
	fine: {
		inline: { icon: "icon-xs", text: "xs", toggle: "sm", glyph: small },
		tool,
		canvas: tool,
	},
	coarse: {
		inline: { icon: "icon", text: "sm", toggle: "default", glyph: medium },
		tool: touch,
		canvas: touch,
	},
} satisfies Record<"fine" | "coarse", Record<Tier, Scale>>;

export function useScale(tier: Tier): Scale {
	const coarse = useMediaQuery({ pointer: "coarse" });

	return scales[coarse ? "coarse" : "fine"][tier];
}
