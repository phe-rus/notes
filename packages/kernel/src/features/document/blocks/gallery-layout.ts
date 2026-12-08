export type GalleryLayout =
	| "single"
	| "collage"
	| "quilt"
	| "justified"
	| "masonry";
export type GalleryRect = {
	x: number;
	y: number;
	width: number;
	height: number;
};

function arrangeBase(
	ratios: number[],
	width: number,
	layout: GalleryLayout,
): GalleryRect[] {
	const gap = 6;
	const columns = Math.max(
		1,
		Math.min(ratios.length, 3, Math.floor(width / 150)),
	);
	if (layout === "single" || ratios.length === 1 || columns === 1) {
		let y = 0;
		return ratios.map((ratio) => {
			const height = width / ratio;
			const rect = { x: 0, y, width, height };
			y += height + gap;
			return rect;
		});
	}
	if (layout === "justified") {
		const result: GalleryRect[] = [];
		let y = 0;
		for (let start = 0; start < ratios.length; ) {
			let sum = 0;
			let end = start;
			while (end < ratios.length && sum * 155 + (end - start) * gap < width)
				sum += ratios[end++] ?? 1;
			const height = Math.min(220, (width - (end - start - 1) * gap) / sum);
			let x = 0;
			for (let index = start; index < end; index++) {
				const itemWidth = (ratios[index] ?? 1) * height;
				result.push({ x, y, width: itemWidth, height });
				x += itemWidth + gap;
			}
			y += height + gap;
			start = end;
		}
		return result;
	}
	if (layout === "masonry") {
		const heights = Array<number>(columns).fill(0);
		const itemWidth = (width - (columns - 1) * gap) / columns;
		return ratios.map((ratio) => {
			const column = heights.indexOf(Math.min(...heights));
			const height = itemWidth / ratio;
			const rect = {
				x: column * (itemWidth + gap),
				y: heights[column] ?? 0,
				width: itemWidth,
				height,
			};
			heights[column] = rect.y + height + gap;
			return rect;
		});
	}
	const result: GalleryRect[] = [];
	let y = 0;
	if (layout === "collage" && ratios.length >= 3) {
		const height = width * 0.62;
		const heroWidth = (width - gap) * 0.64;
		result.push({ x: 0, y, width: heroWidth, height });
		for (let n = 0; n < 2; n++)
			result.push({
				x: heroWidth + gap,
				y: (n * (height + gap)) / 2,
				width: width - heroWidth - gap,
				height: (height - gap) / 2,
			});
		y += height + gap;
	}
	while (result.length < ratios.length) {
		const count = Math.min(
			layout === "quilt" && result.length % 3 === 0 ? 2 : columns,
			ratios.length - result.length,
		);
		const height = width / (count === 1 ? 2 : count);
		const start = result.length;
		let x = 0;
		for (let n = 0; n < count; n++) {
			const weight =
				layout === "quilt" && count === 2
					? n === start % 2
						? 0.62
						: 0.38
					: 1 / count;
			const itemWidth = (width - (count - 1) * gap) * weight;
			result.push({ x, y, width: itemWidth, height });
			x += itemWidth + gap;
		}
		y += height + gap;
	}
	return result;
}

export function arrangeImages(
	ratios: number[],
	width: number,
	layout: GalleryLayout,
	captions: boolean[] = [],
): GalleryRect[] {
	const raw = arrangeBase(ratios, Math.max(1, width), layout);
	const placed: GalleryRect[] = [];
	for (let index = 0; index < raw.length; index++) {
		const rect = raw[index];
		if (!rect) continue;
		let offset = 0;
		for (let before = 0; before < index; before++) {
			const prior = raw[before];
			const actual = placed[before];
			if (!prior || !actual || prior.y + prior.height > rect.y + 0.1) continue;
			if (
				layout === "masonry" &&
				(prior.x + prior.width <= rect.x || rect.x + rect.width <= prior.x)
			)
				continue;
			offset = Math.max(
				offset,
				actual.y + actual.height - prior.y - prior.height,
			);
		}
		placed.push({
			...rect,
			y: rect.y + offset,
			height: rect.height + (captions[index] ? 20 : 0),
		});
	}
	return placed;
}
