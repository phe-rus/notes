import { useEffect, useState } from "react";
export function useReaderSelection() {
	const [selection, setSelection] = useState<{
		quote: string;
		block: number;
	} | null>(null);
	useEffect(() => {
		const changed = () => {
			const range = window.getSelection();
			const node = range?.anchorNode;
			const element = node instanceof Element ? node : node?.parentElement;
			const block = element?.closest("[data-b]");
			const quote = range?.toString().trim();
			if (!quote || !block?.closest("[data-consumer-reader]")) {
				setSelection(null);
				return;
			}
			setSelection({
				quote: quote.slice(0, 2000),
				block: Number(block.getAttribute("data-b")) || 0,
			});
		};
		document.addEventListener("selectionchange", changed);
		return () => document.removeEventListener("selectionchange", changed);
	}, []);
	return selection;
}
