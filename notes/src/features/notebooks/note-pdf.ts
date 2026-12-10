import { invokeCommand } from "@/lib/platform";

/** Opens the system print dialog for the open note (the print stylesheet keeps only the note). */
export async function printNote(open?: () => Promise<void>) {
	if (open) {
		await open();
		for (let waited = 0; waited < 3000; waited += 100) {
			if (document.querySelector("[data-lexical-editor]")?.textContent) break;
			await new Promise((resolve) => setTimeout(resolve, 100));
		}
		await new Promise((resolve) => setTimeout(resolve, 400));
	}
	await invokeCommand("print_note");
}

/**
 * Asks where to save, opens the note so it is what the window shows, then has the window
 * print itself to that file (the print stylesheet keeps only the note). Returns the file,
 * or null when the person cancelled.
 */
export async function saveNoteAsPdf(name: string, open: () => Promise<void>) {
	const path = await invokeCommand<string | null>("choose_pdf_path", {
		args: { name },
	});
	if (!path) return null;
	await open();
	// Wait for the editor to hold the note before printing.
	for (let waited = 0; waited < 3000; waited += 100) {
		if (document.querySelector("[data-lexical-editor]")?.textContent) break;
		await new Promise((resolve) => setTimeout(resolve, 100));
	}
	await new Promise((resolve) => setTimeout(resolve, 400));
	await invokeCommand("export_pdf", { args: { path } });

	return path;
}
