import { tagHue } from "@notables/kernel/utils/tag-hue";
import { cn } from "@passui/react/cn";

/**
 * A cover made from the book itself: its title in serif on a wash of a colour
 * picked by the title, the same way a tag picks its colour.
 */
export function BookCover({
	title,
	author,
	className,
	small,
	compact,
}: {
	title: string;
	author?: string;
	className?: string;
	small?: boolean;
	/** Smaller type, for a cover shown narrow. */
	compact?: boolean;
}) {
	const hue = tagHue(title);
	return (
		<div
			role="img"
			aria-label={title}
			style={{
				backgroundImage: `linear-gradient(165deg, oklch(0.9 0.06 ${hue}), oklch(0.68 0.11 ${(hue + 25) % 360}))`,
			}}
			className={cn(
				"relative flex aspect-[2/3] shrink-0 flex-col justify-between overflow-hidden rounded-lg text-center shadow-md",
				small ? "p-1" : "p-3",
				className,
			)}
		>
			<span
				className={cn(
					"line-clamp-4 font-serif leading-tight text-[oklch(0.28_0.06_30)]",
					small
						? "text-[0.4rem]"
						: compact
							? "text-[0.5rem] leading-tight"
							: "text-sm",
				)}
			>
				{small ? "" : title}
			</span>
			{!small && !compact && author && (
				<span className="text-[0.5rem] font-semibold uppercase tracking-widest text-[oklch(0.3_0.05_30)]/80">
					{author}
				</span>
			)}
		</div>
	);
}
