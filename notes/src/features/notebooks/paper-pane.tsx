import { CloseIcon } from "@passui/icons/close";
import { Button } from "@passui/react/button";
import { cn } from "@passui/react/cn";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createAtom, useSelector } from "@tanstack/react-store";
import { useState } from "react";
import { createPortal } from "react-dom";
import { preferences } from "@/features/settings/preferences";
import { invokeCommand } from "@/lib/platform";
import { BusinessForm } from "./business-form";
import { InvoicePaper, PaperPreview } from "./invoice-paper";
import { printNote, saveNoteAsPdf } from "./note-pdf";
import { type Artifact, refreshNotebook } from "./notebook";
import { PaperCheck } from "./paper-check";
import {
	PAPER_ACCENTS,
	type PaperDoc,
	type PaperStyle,
	paperStyleOf,
	paperStyleText,
} from "./paper-model";

/** The note whose paper is open beside it, if any. */
export const paperOpen = createAtom<string | null>(null);

/** A plain choice: flat text buttons, the chosen one on a solid fill. No glass, no shadow. */
function Choice<T extends string>({
	label,
	value,
	options,
	onChange,
}: {
	label: string;
	value: T;
	options: Array<{ value: T; label: string }>;
	onChange: (value: T) => void;
}) {
	return (
		<fieldset
			aria-label={label}
			className="m-0 flex items-center gap-0.5 border-0 p-0"
		>
			{options.map((option) => (
				<button
					key={option.value}
					type="button"
					aria-pressed={value === option.value}
					onClick={() => onChange(option.value)}
					className={cn(
						"rounded-lg px-2.5 py-1 text-footnote text-label-secondary",
						value === option.value &&
							"bg-fill-secondary font-semibold text-label",
					)}
				>
					{option.label}
				</button>
			))}
		</fieldset>
	);
}

/**
 * An invoice or receipt as paper, in a pane beside the note: the note's rows laid out on A4 in
 * the look you choose, ready to print or save as a PDF. "Your business" (logo, name, clients,
 * numbering) lives here too, since this is where it is used.
 */
export function PaperPane({ note, doc }: { note: Artifact; doc: PaperDoc }) {
	const client = useQueryClient();
	const { businessLogo } = useSelector(preferences);
	const [view, setView] = useState<"paper" | "business" | "check">("paper");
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
		<aside
			aria-label="Paper"
			className="paper-pane flex h-full min-w-0 flex-col border-s border-separator/60 bg-fill-quaternary font-sans"
		>
			{createPortal(
				<div className="invoice-print-root" aria-hidden="true">
					<InvoicePaper doc={doc} style={style} logo={businessLogo} />
				</div>,
				document.body,
			)}
			<div className="paper-toolbar flex flex-col gap-2 border-b border-separator/50 px-4 py-3">
				<div className="flex items-center gap-2">
					<span className="grow text-footnote font-semibold">
						{view === "paper"
							? "Paper"
							: view === "business"
								? "Your business"
								: "Check a document"}
					</span>
					{view !== "paper" && (
						<Button variant="ghost" size="sm" onClick={() => setView("paper")}>
							Back to the paper
						</Button>
					)}
					<Button
						variant="ghost"
						size="sm"
						aria-label="Close the paper"
						onClick={() => paperOpen.set(null)}
					>
						<CloseIcon aria-hidden className="size-4" />
					</Button>
				</div>
				{view === "paper" && (
					<>
						<div className="flex flex-wrap items-center gap-x-4 gap-y-1">
							<Choice
								label="Layout"
								value={style.layout}
								onChange={(layout) => change({ layout })}
								options={[
									{ value: "modern", label: "Modern" },
									{ value: "classic", label: "Classic" },
									{ value: "minimal", label: "Minimal" },
								]}
							/>
							<Choice
								label="Typeface"
								value={style.font}
								onChange={(font) => change({ font })}
								options={[
									{ value: "serif", label: "Serif" },
									{ value: "sans", label: "Sans" },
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
											"size-4 rounded-full ring-offset-2 ring-offset-fill-quaternary",
											style.accent === accent.value && "ring-2 ring-label",
										)}
										style={{ background: accent.value }}
									/>
								))}
							</fieldset>
						</div>
						<div className="flex items-center gap-1">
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
								onClick={() => setView("check")}
							>
								Check a document
							</Button>
							<span className="grow" />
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
						</div>
					</>
				)}
			</div>
			{problem && (
				<p className="bg-danger/10 px-4 py-2 text-footnote text-danger">
					{problem}
				</p>
			)}
			<div className="min-h-0 grow overflow-y-auto">
				{view === "paper" ? (
					<PaperPreview doc={doc} style={style} logo={businessLogo} />
				) : view === "check" ? (
					<PaperCheck />
				) : (
					<div className="flex flex-col gap-5 px-4 py-5">
						<BusinessForm />
					</div>
				)}
			</div>
		</aside>
	);
}
