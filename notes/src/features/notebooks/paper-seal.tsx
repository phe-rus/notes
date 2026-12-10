import { useEffect, useState } from "react";
import { invokeCommand } from "@/lib/platform";
import type { PaperDoc } from "./paper-model";

type Sealed = {
	seal: string;
	issuer_id: string;
	check_code: string;
	modules: number;
	path: string;
};

/**
 * The seal for a document as it reads: signed again only when the words or numbers change,
 * never for a change of look. Null until signed, or when the notebook cannot sign.
 */
export function usePaperSeal(doc: PaperDoc): Sealed | null {
	const [sealed, setSealed] = useState<Sealed | null>(null);
	const contents = JSON.stringify(doc);
	useEffect(() => {
		let stale = false;
		const summary = JSON.stringify({
			v: 1,
			k: doc.kind[0],
			no: doc.number,
			on: doc.date,
			total: doc.total,
		});
		invokeCommand<Sealed>("seal_document", { args: { summary, contents } })
			.then((result) => {
				if (!stale) setSealed(result);
			})
			.catch(() => {
				if (!stale) setSealed(null);
			});
		return () => {
			stale = true;
		};
	}, [contents, doc]);
	return sealed;
}

/** The seal as a QR code, drawn as one path so it prints crisp and stays scannable in the accent. */
export function SealCode({
	sealed,
	ink,
	size,
}: {
	sealed: Sealed;
	ink: string;
	size: number;
}) {
	const pad = 4;
	return (
		<svg
			viewBox={`${-pad} ${-pad} ${sealed.modules + pad * 2} ${sealed.modules + pad * 2}`}
			width={size}
			height={size}
			shapeRendering="crispEdges"
			// Artwork, not an icon: the app's icon style would fade it.
			data-brand=""
			role="img"
			aria-label="Verification code"
		>
			<rect
				x={-pad}
				y={-pad}
				width={sealed.modules + pad * 2}
				height={sealed.modules + pad * 2}
				fill="#fff"
			/>
			<path d={sealed.path} fill={ink} />
		</svg>
	);
}
