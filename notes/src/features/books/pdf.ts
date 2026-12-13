import {
	GlobalWorkerOptions,
	getDocument,
} from "pdfjs-dist/legacy/build/pdf.mjs";
import workerUrl from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";
import { invokeCommand } from "@/lib/platform";

GlobalWorkerOptions.workerSrc = workerUrl;

/** The worker owns these decrypted bytes only while the PDF reader is mounted. */
export async function openPdf(id: string) {
	const bytes = await invokeCommand<ArrayBuffer>("books_pdf", { args: { id } });
	const assets = import.meta.env.DEV ? "/node_modules/pdfjs-dist/" : "/pdf/";
	return getDocument({
		data: new Uint8Array(bytes),
		cMapUrl: `${assets}cmaps/`,
		cMapPacked: true,
		standardFontDataUrl: `${assets}standard_fonts/`,
		wasmUrl: `${assets}wasm/`,
		iccUrl: `${assets}iccs/`,
		enableXfa: false,
		maxImageSize: 16_000_000,
		canvasMaxAreaInBytes: 64_000_000,
	});
}
