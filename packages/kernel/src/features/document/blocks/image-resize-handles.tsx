import { Button } from "@passui/react/button";
import { type RefObject, useRef } from "react";

type Props = {
	target: RefObject<HTMLElement | null>;
	width: number;
	onPreview: (width: number | null) => void;
	onCommit: (width: number) => void;
};

export function ImageResizeHandles({
	target,
	width,
	onPreview,
	onCommit,
}: Props) {
	const drag = useRef<{
		x: number;
		width: number;
		parentWidth: number;
		value: number;
	} | null>(null);
	const cancel = () => {
		drag.current = null;
		onPreview(null);
	};
	return [-1, 1].map((side) => (
		<Button
			key={side}
			variant="ghost"
			aria-label={
				side === -1 ? "Resize image from left" : "Resize image from right"
			}
			className={
				"absolute! top-1/2 z-10 h-10! w-4! -translate-y-1/2 touch-none cursor-ew-resize rounded-full p-0! opacity-0 transition-opacity group-hover/image:opacity-100 group-hover/gallery:opacity-100 focus-visible:opacity-100 " +
				(side === -1 ? "left-0" : "right-0")
			}
			onPointerDown={(event) => {
				event.preventDefault();
				event.stopPropagation();
				const parentWidth =
					target.current?.parentElement?.getBoundingClientRect().width ?? 0;
				if (!parentWidth) return;
				drag.current = { x: event.clientX, width, parentWidth, value: width };
				event.currentTarget.setPointerCapture(event.pointerId);
			}}
			onPointerMove={(event) => {
				const active = drag.current;
				if (!active) return;
				active.value = Math.max(
					20,
					Math.min(
						100,
						active.width +
							(side * (event.clientX - active.x) * 200) / active.parentWidth,
					),
				);
				onPreview(active.value);
			}}
			onPointerUp={(event) => {
				if (!drag.current) return;
				const value = drag.current.value;
				drag.current = null;
				onCommit(value);
				onPreview(null);
				event.currentTarget.releasePointerCapture(event.pointerId);
			}}
			onPointerCancel={cancel}
			onLostPointerCapture={cancel}
			onKeyDown={(event) => {
				if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
				event.preventDefault();
				onCommit(
					Math.max(
						20,
						Math.min(100, width + (event.key === "ArrowRight" ? 5 : -5) * side),
					),
				);
			}}
		>
			<span
				aria-hidden
				className="h-6 w-0.5 rounded-full bg-paper shadow-sm ring-1 ring-label-secondary/40"
			/>
		</Button>
	));
}
