import { cn } from "@passui/react/cn";
import { useMatches, useNavigate } from "@tanstack/react-router";
import { type PropsWithChildren, useEffect, useState } from "react";
import { WindowFrame } from "@/components/window-frame";
import { ALL_NOTES_ID, notesIn } from "@/features/notebooks/notebook";
import { NotebookDeleteDialog } from "@/features/notebooks/notebook-delete-dialog";
import { NotebookLibrary } from "@/features/notebooks/notebook-library";
import { NotebookPageHeader } from "@/features/notebooks/notebook-page-header";
import { useNotebook } from "@/features/notebooks/notebook-state";
import { NotebookTabs, type TabId } from "@/features/notebooks/notebook-tabs";

/**
 * The notebook window: the Library on the sidebar surface and the page on a
 * sheet of paper beside it. Past `md` they sit side by side; below it the
 * Library fills the screen until something is opened, and the sections become
 * tabs along the bottom.
 */
export function NotebookSidebar({ children }: PropsWithChildren) {
	const notebook = useNotebook();
	const navigate = useNavigate();
	const { byId, selectedId, folderId, atFront } = notebook;
	const leaf = useMatches().at(-1)?.staticData;
	const pageTitle = leaf?.title;
	const showList = leaf?.list === true;
	const [hidden, setHidden] = useState(false);
	const [tab, setTab] = useState<TabId>("workspace");

	// Mod+B hides the Library, Mod+N makes a note, Mod+K opens search: the
	// shortcuts the design shows. They listen on the window, which only an
	// effect can reach.
	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if (!(event.metaKey || event.ctrlKey)) return;
			const key = event.key.toLowerCase();
			if (key === "b") setHidden((value) => !value);
			else if (key === "n") void notebook.create(null);
			else if (key === "k") void navigate({ to: "/search" });
			else return;
			event.preventDefault();
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [notebook.create, navigate]);

	const note = byId.get(selectedId ?? "");
	const folder = byId.get(note?.parentId ?? folderId ?? "");
	const listFolderId = folderId ?? ALL_NOTES_ID;
	const count = showList ? notesIn(notebook.artifacts, listFolderId).length : 0;
	const title = showList
		? (byId.get(listFolderId)?.name ?? pageTitle ?? "Notes")
		: (note?.name ?? folder?.name ?? pageTitle);

	return (
		<WindowFrame>
			<aside
				aria-label="Notebook"
				inert={hidden}
				className={cn(
					"shrink-0 overflow-hidden select-none md:transition-[width] md:duration-(--duration-fast) md:ease-standard motion-reduce:transition-none",
					"max-md:w-full",
					hidden ? "md:w-0" : "md:w-64",
					// On a phone the page takes the whole screen once you leave the front.
					!atFront && "max-md:hidden",
				)}
			>
				<NotebookLibrary
					notebook={notebook}
					tab={tab}
					onHide={() => setHidden(true)}
				/>
			</aside>

			<main
				className={cn(
					"squircle bg-surface shadow-[inset_0_0_0_0.5px_color-mix(in_srgb,var(--color-glass-rim)_55%,transparent),inset_0_0.5px_0_var(--color-glass-specular)] [--squircle-radius:0.625rem] m-1.5 ms-0 flex min-w-0 flex-1 overflow-hidden max-md:m-0 max-md:[--squircle-radius:0px]",
					hidden && "md:ms-1.5",
					atFront && "max-md:hidden",
				)}
			>
				<div className="relative flex min-h-0 min-w-0 grow flex-col">
					<NotebookPageHeader
						title={title}
						subtitle={
							// Only a folder says how many notes it holds; the front page does not.
							showList && folderId
								? count === 1
									? "1 note"
									: `${count} notes`
								: undefined
						}
						folderName={note ? folder?.name : undefined}
						libraryHidden={hidden}
						backOnDesktop={note !== undefined}
						onCreate={
							showList
								? () =>
										notebook.create(
											listFolderId === ALL_NOTES_ID ? null : listFolderId,
										)
								: undefined
						}
						onBack={() =>
							note?.parentId
								? void navigate({
										to: "/folder/$id",
										params: { id: note.parentId },
									})
								: notebook.select(null)
						}
						onShowLibrary={() => setHidden(false)}
					/>
					{/* The page runs up under the glass header, so it makes room for it at the top. */}
					<div className={cn("min-h-0 grow overflow-y-auto", "pt-12")}>
						{children}
					</div>
				</div>
			</main>

			{atFront && (
				<NotebookTabs
					tab={tab}
					onTab={setTab}
					onCreate={() => notebook.create(null)}
				/>
			)}

			<NotebookDeleteDialog notebook={notebook} />
		</WindowFrame>
	);
}
