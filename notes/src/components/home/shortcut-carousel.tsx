import { cn } from "@passui/react/cn";
import { Link } from "@tanstack/react-router";
import {
	type ReactNode,
	useCallback,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import {
	readHomeShortcut,
	rememberHomeShortcut,
} from "@/features/notebooks/home";

const CAROUSEL = {
	/** Width of the card in focus, of the ones beside it, and of the slivers at the edges. */
	/** Space kept clear at each side of the row; no card is ever drawn in it. */
	margin: 16,
	medium: 104,
	small: 48,
	height: 208,
	gap: 1,
};

type Shortcut = {
	search?: { view: "all" };
	to: "/search" | "/upcoming" | "/" | "/books" | "/templates";
	name: string;
	icon: ReactNode;
	/** One line under the name, shown on the card in focus. */
	caption: string;
	/** The picture that fills the card. */
	art?: ReactNode;
	/** A photo that fills the card; used instead of the drawn picture when there is one. */
	image?: string;
	/** Gradient behind the picture. */
	tone: string;
	count?: number | string;
};

type Props = { items: Shortcut[] };

export function ShortcutCarousel({ items }: Props) {
	const scroller = useRef<HTMLDivElement>(null);
	const cards = useRef<(HTMLAnchorElement | null)[]>([]);
	const [view, setView] = useState(0);
	const stride = CAROUSEL.medium + CAROUSEL.gap;
	const remembered = useRef(readHomeShortcut());
	const restored = useRef(false);

	const place = useCallback(() => {
		const box = scroller.current;
		if (!box || view === 0) return;
		const { gap, margin, medium, small } = CAROUSEL;
		// The three cards in view fill the lane from margin to margin exactly.
		const large = view - margin * 2 - medium - small - gap * 2;
		const u = box.scrollLeft / stride;
		const end = Math.max(0, Math.min(2, u - (items.length - 3)));
		const widths = items.map((_, i) => cardWidth(i - u, large, end));
		// Cards are laid from the left margin; one with no width takes no gap, so nothing jumps as it appears.
		const lefts: number[] = [];
		let edge = margin;
		for (const w of widths) {
			lefts.push(edge);
			edge += w + gap * Math.min(1, w / 8);
		}
		const shift = 0;
		items.forEach((_, i) => {
			const card = cards.current[i];
			if (!card) return;
			card.style.width = `${widths[i]}px`;
			card.style.transform = `translate3d(${lefts[i] + shift}px,0,0)`;
			const badge = card.querySelector<HTMLElement>("[data-badge]");
			if (badge) {
				badge.style.opacity = String(
					Math.max(0, Math.min(1, (widths[i] - 140) / 50)),
				);
			}
			// The name fades out as its card becomes a sliver.
			const label = card.lastElementChild as HTMLElement | null;
			if (label) {
				label.style.opacity = String(
					Math.max(0, Math.min(1, (widths[i] - 140) / 50)),
				);
			}
		});
	}, [items, stride, view]);

	useLayoutEffect(() => {
		const box = scroller.current;
		if (!box) return;
		const measure = () => setView(box.clientWidth);
		measure();
		const watch = new ResizeObserver(measure);
		watch.observe(box);
		return () => watch.disconnect();
	}, []);

	// Restore once; rerenders and size measurements must not reset the user's scroll.
	useLayoutEffect(() => {
		const box = scroller.current;
		if (box && view > 0 && !restored.current) {
			const index = Math.max(
				0,
				items.findIndex((item) => item.to === remembered.current),
			);
			box.scrollLeft = index * stride;
			restored.current = true;
		}
		place();
	}, [items, stride, view, place]);

	return (
		<div
			ref={scroller}
			onScroll={() =>
				requestAnimationFrame(() => {
					place();
					if (!restored.current || !scroller.current) return;
					const index = Math.max(
						0,
						Math.min(
							items.length - 1,
							Math.round(scroller.current.scrollLeft / stride),
						),
					);
					const destination = items[index]?.to;
					if (destination && remembered.current !== destination) {
						remembered.current = destination;
						rememberHomeShortcut(destination);
					}
				})
			}
			style={{ height: CAROUSEL.height }}
			className="-mx-4 mt-2 mb-1 snap-x snap-mandatory overflow-x-auto overscroll-x-contain [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
		>
			<div
				className="relative h-full"
				style={{ width: view + (items.length - 1) * stride }}
			>
				{items.map((item, i) => (
					<span
						key={item.to}
						aria-hidden
						className="absolute top-0 h-full snap-center snap-always"
						style={{ left: i * stride + (view - stride) / 2, width: stride }}
					/>
				))}
				<div
					className="sticky start-0 h-full overflow-hidden"
					style={{
						width: view,
						clipPath: `inset(0 ${CAROUSEL.margin}px)`,
					}}
				>
					{items.map((item, i) => (
						<Link
							key={item.to}
							to={item.to}
							search={item.search}
							ref={(el) => {
								cards.current[i] = el;
							}}
							onClick={(event) => {
								// A card off to the side first slides into focus; the one in focus opens.
								const box = scroller.current;
								if (box && Math.abs(box.scrollLeft - i * stride) > stride / 3) {
									event.preventDefault();
									box.scrollTo({ left: i * stride, behavior: "smooth" });
								} else {
									rememberHomeShortcut(item.to);
								}
							}}
							className={cn(
								"absolute top-0 left-0 h-full overflow-hidden rounded-[1.75rem] bg-gradient-to-br text-white will-change-transform",
								item.tone,
							)}
						>
							<span className="absolute inset-0">
								{item.image ? (
									<img
										src={item.image}
										alt=""
										draggable={false}
										className="size-full object-cover"
									/>
								) : (
									item.art
								)}
							</span>
							{/* The title sits on a band that blurs more toward the bottom edge, so it reads as part of the picture. */}
							<span className="absolute inset-x-0 bottom-0 h-32 backdrop-blur-[2px] [mask-image:linear-gradient(to_top,black,transparent)]" />
							<span className="absolute inset-x-0 bottom-0 h-24 backdrop-blur-md [mask-image:linear-gradient(to_top,black_30%,transparent)]" />
							<span className="absolute inset-x-0 bottom-0 h-16 backdrop-blur-xl [mask-image:linear-gradient(to_top,black_20%,transparent)]" />
							<span className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/65 via-black/25 to-transparent" />
							{item.count !== undefined && (
								<span
									data-badge
									className="absolute end-3 top-3 min-w-6 rounded-full bg-white/95 px-2 text-center font-semibold text-[12px] text-accent-text leading-6 tabular-nums"
								>
									{item.count}
								</span>
							)}
							<span className="absolute start-4 bottom-4 flex w-48 flex-col">
								<span className="whitespace-nowrap font-semibold text-title3 leading-tight">
									{item.name}
								</span>
								<span className="whitespace-nowrap text-footnote text-white/80">
									{item.caption}
								</span>
							</span>
						</Link>
					))}
				</div>
			</div>
		</div>
	);
}

function cardWidth(away: number, large: number, end: number) {
	const { medium, small } = CAROUSEL;
	if (away >= 3) return 0;
	if (away >= 2) return small * (3 - away);
	if (away >= 1) return medium + (small - medium) * (away - 1);
	if (away >= 0) return large + (medium - large) * away;
	// Cards already scrolled past shrink away, or settle as the pill and partial card at the end.
	const near = end <= 1 ? small * end : small + (medium - small) * (end - 1);
	const far = end <= 1 ? 0 : small * (end - 1);
	if (away >= -1) return large + (near - large) * -away;
	if (away >= -2) return near + (far - near) * (-away - 1);
	return 0;
}
