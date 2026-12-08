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
}: {
	title: string;
	author?: string;
	className?: string;
	small?: boolean;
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
				small ? "p-1" : "p-4",
				className,
			)}
		>
			<span
				className={cn(
					"line-clamp-4 font-serif leading-tight text-[oklch(0.28_0.06_30)]",
					small ? "text-[0.4rem]" : "text-xl",
				)}
			>
				{small ? "" : title}
			</span>
			{!small && author && (
				<span className="text-[0.625rem] font-semibold uppercase tracking-widest text-[oklch(0.3_0.05_30)]/80">
					{author}
				</span>
			)}
		</div>
	);
}
