import { type ReactNode, useLayoutEffect, useRef } from "react";

type Props = {
	children: ReactNode;
	width?: number;
	height?: number;
	maxWidth?: number;
	fraction?: number;
};

/** Scale thumbnail artwork to its available space, independent of device breakpoints. */
export function PreviewFrame({
	children,
	width = 200,
	height = 132,
	maxWidth = 165,
	fraction = 1,
}: Props) {
	const frame = useRef<HTMLDivElement>(null);
	useLayoutEffect(() => {
		const element = frame.current;
		if (!element) return;
		const measure = () =>
			element.style.setProperty(
				"--preview-scale",
				String(element.clientWidth / width),
			);
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(element);
		return () => observer.disconnect();
	}, [width]);
	return (
		<div
			ref={frame}
			className="relative mx-auto w-full min-w-0 overflow-hidden"
			style={{
				width: `${fraction * 100}%`,
				maxWidth,
				aspectRatio: `${width} / ${height}`,
			}}
		>
			<div
				className="absolute top-0 left-0 origin-top-left"
				style={{ width, height, transform: "scale(var(--preview-scale, 0))" }}
			>
				{children}
			</div>
		</div>
	);
}
