import { useBlobUrl } from "@notables/kernel/utils/blobs";
import { tagHue } from "@notables/kernel/utils/tag-hue";
import { cn } from "@passui/react/cn";

const SHADOW = {
	large:
		"shadow-[0_0_0_0.5px_rgba(40,30,0,0.2),0_10px_27px_rgba(40,30,0,0.16)]",
	card: "shadow-[0_0_0_0.5px_rgba(40,30,0,0.2),0_3px_8px_rgba(40,30,0,0.16)]",
	small: "shadow-[0_0_0_0.5px_rgba(40,30,0,0.2),0_1px_2px_rgba(40,30,0,0.16)]",
};

/**
 * A cover made from the book itself, drawn the way the design draws every
 * cover: the title in serif on a wash of a colour the title picks, a dark spine
 * down the left edge, a hairline ring and a soft shadow.
 */
export function BookCover({
	title,
	author,
	className,
	small,
	compact,
	feature,
	imageId,
	image: suppliedImage,
}: {
	title: string;
	author?: string;
	className?: string;
	small?: boolean;
	/** Smaller type, for a cover shown narrow. */
	compact?: boolean;
	/** The deeper shadow of a cover that stands out on a feature card. */
	feature?: boolean;
	/** A picture the author chose, drawn instead of the title on a wash of colour. */
	imageId?: string | null;
	image?: string;
}) {
	const hue = tagHue(title);
	const blobImage = useBlobUrl(imageId ?? "", "image/png", "");
	const image = suppliedImage ?? blobImage;
	return (
		<div
			data-book-cover
			role="img"
			aria-label={title}
			style={{
				backgroundImage: image
					? `url("${image}")`
					: `linear-gradient(165deg, oklch(0.9 0.06 ${hue}), oklch(0.68 0.11 ${(hue + 25) % 360}))`,
				backgroundSize: "cover",
				backgroundPosition: "center",
			}}
			className={cn(
				"relative flex aspect-[2/3] shrink-0 flex-col justify-between overflow-hidden text-center",
				small
					? "rounded-[3px] px-[12%] pt-[14%]"
					: "rounded-lg p-3 ps-[1.1rem]",
				small ? SHADOW.small : feature ? SHADOW.large : SHADOW.card,
				className,
			)}
		>
			<i
				aria-hidden
				className="absolute inset-y-0 left-0 w-[7%] bg-[linear-gradient(90deg,rgba(0,0,0,0.28),rgba(0,0,0,0))]"
			/>
			{!image && (
				<span
					data-book-cover-title
					className={cn(
						"line-clamp-4 font-serif leading-tight text-[oklch(0.28_0.06_30)]",
						small ? "text-[0.34rem]" : compact ? "text-[0.55rem]" : "text-sm",
					)}
				>
					{title}
				</span>
			)}
			{!image && !small && !compact && author && (
				<span className="line-clamp-2 text-[0.5rem] font-semibold uppercase tracking-widest text-[oklch(0.3_0.05_30)]/80">
					{author}
				</span>
			)}
		</div>
	);
}
