import { Button } from "@passui/react/button";
import { cn } from "@passui/react/cn";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from "@passui/react/dialog";
import { SegmentedControl } from "@passui/react/segmented-control";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useSelector } from "@tanstack/react-store";
import { useState } from "react";
import { createPortal } from "react-dom";
import { preferences } from "@/features/settings/preferences";
import { invokeCommand } from "@/lib/platform";
import { BusinessForm } from "./business-form";
import { InvoicePaper, PaperPreview } from "./invoice-paper";
import { printNote, saveNoteAsPdf } from "./note-pdf";
import { type Artifact, refreshNotebook } from "./notebook";
import {
	PAPER_ACCENTS,
	type PaperDoc,
	type PaperStyle,
	paperStyleOf,
	paperStyleText,
} from "./paper-model";

/**
 * An invoice or receipt as paper: the note's rows laid out on A4 in the look you choose, ready to
 * print or save as a PDF. "Your business" (logo, name, clients, numbering) lives here too, since
 * this is where it is used.
 */
export function PaperDialog({
	note,
	doc,
	onClose,
}: {
	note: Artifact;
	doc: PaperDoc;
	onClose: () => void;
}) {
	const client = useQueryClient();
	const { businessLogo } = useSelector(preferences);
	const [view, setView] = useState<"paper" | "business">("paper");
	const [problem, setProblem] = useState<string | null>(null);
	const style = paperStyleOf(note);
	const save = useMutation({
		mutationFn: (next: PaperStyle) =>
			invokeCommand("set_paper_style", {
				args: { id: note.id, style: paperStyleText(next) },
			}),
		onSuccess: () => refreshNotebook(client),
	});
	const change = (patch: Partial<PaperStyle>) =>
		save.mutate({ ...style, ...patch });
	const name = note.name || (doc.kind === "invoice" ? "Invoice" : "Receipt");

	return (
		<>
			{createPortal(
				<div className="invoice-print-root" aria-hidden="true">
					<InvoicePaper doc={doc} style={style} logo={businessLogo} />
				</div>,
				document.body,
			)}
			<Dialog open onOpenChange={({ open }) => !open && onClose()}>
				<DialogContent className="paper-dialog flex h-[90vh] w-[min(96vw,1080px)] max-w-none flex-col gap-0 overflow-hidden p-0">
					<DialogTitle className="sr-only">{name} on paper</DialogTitle>
					<DialogDescription className="sr-only">
						Choose how it looks, then print it or save it as a PDF.
					</DialogDescription>
					<div className="paper-toolbar flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-separator/50 px-5 py-3 font-sans">
						{view === "paper" ? (
							<>
								<SegmentedControl
									aria-label="Layout"
									className="bg-separator/50! rounded-2xl!"
									value={style.layout}
									onValueChange={(layout) =>
										change({ layout: layout as PaperStyle["layout"] })
									}
									options={[
										{ value: "modern", label: "Modern" },
										{ value: "classic", label: "Classic" },
										{ value: "minimal", label: "Minimal" },
									]}
								/>
								<fieldset
									aria-label="Accent colour"
									className="m-0 flex items-center gap-2 border-0 p-0"
								>
									{PAPER_ACCENTS.map((accent) => (
										<button
											key={accent.value}
											type="button"
											aria-label={accent.label}
											aria-pressed={style.accent === accent.value}
											onClick={() => change({ accent: accent.value })}
											className={cn(
												"size-5 rounded-full ring-offset-2 ring-offset-elevated transition-shadow",
												style.accent === accent.value && "ring-2 ring-label",
											)}
											style={{ background: accent.value }}
										/>
									))}
								</fieldset>
								<SegmentedControl
									aria-label="Typeface"
									className="bg-separator/50! rounded-2xl!"
									value={style.font}
									onValueChange={(font) =>
										change({ font: font as PaperStyle["font"] })
									}
									options={[
										{ value: "serif", label: "Serif" },
										{ value: "sans", label: "Sans" },
									]}
								/>
								<span className="grow" />
								<Button
									variant="ghost"
									size="sm"
									onClick={() => setView("business")}
								>
									Your business
								</Button>
								<Button
									variant="ghost"
									size="sm"
									onClick={() =>
										void saveNoteAsPdf(name, async () => {}).catch(() =>
											setProblem("The PDF could not be saved."),
										)
									}
								>
									Save as PDF…
								</Button>
								<Button
									size="sm"
									onClick={() =>
										void printNote().catch(() =>
											setProblem("Printing is not available here."),
										)
									}
								>
									Print…
								</Button>
							</>
						) : (
							<>
								<Button
									variant="ghost"
									size="sm"
									onClick={() => setView("paper")}
								>
									← Back to the paper
								</Button>
								<span className="grow" />
							</>
						)}
						<Button variant="ghost" size="sm" onClick={onClose}>
							Done
						</Button>
					</div>
					{problem && (
						<p className="bg-danger/10 px-5 py-2 text-footnote text-danger">
							{problem}
						</p>
					)}
					<div className="min-h-0 grow overflow-y-auto bg-fill-quaternary">
						{view === "paper" ? (
							<PaperPreview doc={doc} style={style} logo={businessLogo} />
						) : (
							<div className="mx-auto flex max-w-xl flex-col gap-5 px-5 py-6">
								<BusinessForm />
							</div>
						)}
					</div>
				</DialogContent>
			</Dialog>
		</>
	);
}
