import {
	INK_WIDTH,
	type InkStroke,
	strokePath,
} from "@/features/document/ink/ink-model";

/** Handwriting as a static drawing: in read-only documents, books and published pages. */
export function InkView({
	strokes,
	height,
	live,
	className,
}: {
	strokes: InkStroke[];
	height: number;
	/** A stroke still being drawn. */
	live?: InkStroke | null;
	className?: string;
}) {
	return (
		<svg
			viewBox={`0 0 ${INK_WIDTH} ${height}`}
			className={className ?? "note-ink"}
			role="img"
			aria-label="Handwriting"
			preserveAspectRatio="xMidYMin meet"
		>
			{strokes.map((stroke, index) => (
				<path
					// Strokes only ever append or disappear as a whole.
					key={index}
					d={strokePath(stroke)}
					className={`note-ink-${stroke.tool} note-ink-color-${stroke.color}`}
				/>
			))}
			{live && (
				<path
					d={strokePath(live, true)}
					className={`note-ink-${live.tool} note-ink-color-${live.color}`}
				/>
			)}
		</svg>
	);
}
