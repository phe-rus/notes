# Progress and where to resume

Last updated 2026-12-05. Read this first when picking the work up cold. The specs (`docs/specs`) say what to build; this says what is built and what the owner asked for next.

## Rules the owner set (keep following them)

- **Feel and UI before core.** Build screens and how they feel; keep planning light; security must feel seamless. The whole app is still far from the vision, so build more and verify less.
- **Real window only, and only one.** Verify by driving the real desktop window (`tools/live-window`: `start.sh`, `look.ts`). Never a second throwaway window with different data (the owner and Claude must see the same notebook). Never write or run tests. Never Chrome.
- **PassUI parts only** (`@passui/react`, tokens, `glass-bar`), no invented UI. Read the canvas board in `snapshots/` and `note-editor.tsx` before changing a screen. Apple Notes is the reference: icons over words, compact, one rhythm.
- **No Python.** Edit with the editor tools, `sed`, or small `bun` scripts.
- **Sync "just works"**: one switch for normal people; no device lists, QR pairing or route choices.
- Commit only when asked/at natural points; messages end with the `Co-Authored-By` line.

## How to run

- Frontend: `bun run dev` in `notes/` (Vite on :1420). Desktop: `cargo build` in `notes/src-tauri`, then `tools/live-window/start.sh` (the debug binary loads the Vite server, so UI edits hot-reload in the open window).
- `NOTABLES_HOME=<dir>` (debug only) puts config and the notebook in `<dir>`. The real notebook is `~/Documents/notables` (readable mirror) with the sealed store in `.notes/`; the key is in the OS keychain.
- Check: `bunx biome check --write src` and `bunx tsc -b` in `notes/`.

## What exists

**Core (Rust, `notes/src-tauri/src/core`)**: sealed notebook store, keychain key store, recovery words (spec 0003 steps 4-6), process hardening and CSP, starter notebook (`starter.rs`: book, lists, budget, birthday, logins, fuel log with a formula row), readable mirror (`mirror.rs`) now **two-way**: `markdown.rs` reads `.md` edits back on window focus and at open. Rule: apply only if the note is unchanged in the app and holds plain nodes; otherwise keep the app's version and save the file's text as `<name> (your edit).md`; every mirror write also keeps an externally edited file aside first. Fingerprints are in `mirror-seen.json` in the app config dir. Command `sync_from_files`.

**Sidebar and chrome**: fixed top actions and profile, one scroll area with sticky section titles and top/bottom fades, folders show note counts, Recents (every opened note, persisted per device in localStorage), coloured Tags, page header `px-5`, transparent with only a backdrop blur, content on the same edge.

**Cards (`notebook-note-card.tsx`, data parsing in `notebook.ts`)**: each kind gets its own face, chosen from the saved text: budget (left to spend, spent bar, biggest costs: `budgetOf`), countdown (days to go, date badge, checklist progress: `countdownOf`), logins (secrets always dots, dropped before drawing: `secretsOf`), sheet thumbnail (`gridOf`, formulas evaluated), checklists/bullets/headings/ledger rows otherwise.

**Note page**: `note-summary.tsx` band above the page for budget, countdown and column totals (`totalsOf`); `format-panel.tsx` Aa popup is a type specimen sheet (styles, 9 bundled fonts shown in their own faces, 3 drawn spacings; `typography.ts`, saved per device in localStorage); tighter paragraph rhythm from CSS vars; numeric table cells right-align; **formulas** `=SUM|AVG|AVERAGE|MIN|MAX|COUNT(A1:B3, C2, 5)` evaluated by `lib/sheet.ts` (columns are letters, rows count from the header row), the formula stays the cell text and the page shows its result until the cell is focused (`numeric-cells.tsx` plugin + CSS `data-result`).

**Tags**: colour comes from a hash of the name (`lib/tag-hue.ts`, one hue per tag everywhere, oklch tint + faint shadow). Sidebar pills, in-page pills (`TagHuePlugin`), and the All Tags page (`routes/_notes/tags.tsx`, coloured sections of note cards). Sidebar pills, in-page pills and All Tags tiles all open `/tag/<name>`.

## Owner's queue (most recent first; build in this order)

1. **DONE 2026-12-05 — Tags are search by tag** (route `tag.$tag.tsx`; pills everywhere are links; All Tags is the card gallery of tagged notes with small flat tag pills under each card). Clicking a tag (sidebar pill, in-page pill, any tag) opens a tag results view: the notes carrying it, like Search but filtered by tag, and each result goes straight to the note. **All Tags** is a well-made *grid of tag tiles* (coloured, with counts, maybe a peek of notes) that leads to that view; today it is stacked sections of cards. Pills must become real links.
2. **Tables: column and row resize DONE 2026-12-05 (`table-resize.tsx`, widths and heights saved in the note); wide tables scroll sideways with no scrollbar; hover grips with column/row menus (insert, clear, delete) and an outline on the focused cell DONE (`table-grips.tsx`); still open: move column/row, sort, align, floating text toolbar, Turn into, slash menu polish.** Tables can be resized (drag column/row edges), and there are "a lot of things still off" in tables: audit against the board, fix spacing, header, focus, selection, tools. Consider a total row action and formula entry polish.
3. **Refine feel everywhere**: transitions, motion, the Apple approach and appeal. It "looks nice but unrefined". Borrow ideas from **TipTap** (nicer drag handles, bubble/floating menus, slash menu polish, node views, table UX, collaboration-ready structure) while **staying on Lexical** (smaller, more composable). Do not migrate editors.
4. Open from earlier: Recents/Tags sticky handoff (Notebook→Recents verified, Recents→Tags not seen), more note-type pages (opening a note is still the one editor; budget/countdown/sheet only add the band), sheet as a real note kind, password note locking (cards hide secrets but the note itself is plain), mirror Private switch and synced-folder detection (AC-17), Trash page (needs a board), spec 0004 remotes, books/publishing, step 1-2 of the product list (notebook copy, open from folder/zip), backup hint, Linux passcode fallback, Apple key sync, golden fixtures.

**Styling rule (owner, 2026-12-05): the note is PassUI `typeset typeset-base`, and its look lives in code, not in `globals.css`.** The Lexical theme is `notes/src/features/document/editor-theme.ts` (Tailwind utilities on PassUI tokens: page rhythm, checklists, table cells, tags); the Aa panel only feeds typeset's variables (`--typeset-font-body/heading`, `--typeset-leading`). `globals.css` holds only font imports, the transparent window, `--note-serif`, `--window` and two small animations. Ink CSS sits beside its component (`ink/ink.css`); tag pill classes are `TAG_PILL` in `lib/tag-hue.ts`. Do not add custom sizes or new global CSS.

**Editor refinements (2026-12-05, done):** floating selection toolbar, block drag handle with Turn into / Delete, slash menu polish. Still open: link in the floating bar, table move/sort/align, real drag-and-drop check. Dev gotcha: after kernel class changes, `touch notes/src/globals.css` and reload, or the window keeps stale Tailwind CSS.

**Kernel package (2026-12-05).** The editor now lives in `packages/kernel` (spec 0005): `src/features/document` (editor, blocks, plugins), `components`, `hooks`, `utils`, `theme.css` (note fonts incl. Caveat and Patrick Hand, page motion). Built with tsdown into `dist/`: run `bun run dev:kernel` (watch) beside the app, or `bun run --cwd packages/kernel build`. The app wires it in `features/notebooks/note-page.tsx` (saving, folder line, summary band, tag clicks, reload on outside edits). Line height never goes under 1.4 (`MIN_LEADING`).


**Settings, backgrounds and editor type (2026-12-06).** Settings follow the first Notables: profile row, grouped cards (`bg-paper`, hairline border, 14px squircle), 44px rows, accent icon tiles, 320px list + 640px detail with the faint fading divider; Appearance is Theme and Text size rows plus the Accent picker. Controls sit on `bg-separator/50` with an inset ring so they read against the cards. `appearance-boot.ts` applies the saved accent and text size before first paint; **Text size scales the app interface only** (`--type-scale`), never the editor. **Backgrounds, measured from the old screenshots:** window and sidebar `--window` = sidebar `#f3efe6` in light and `#131211` (page black) in dark; lists and settings pages `bg-background` (white) in light; an open note `bg-paper` `#fffdf8` (cream); cards `bg-paper`; dark pages `bg-paper` `#1a1917`. **Editor type:** root is `typeset typeset-lg` (18px, was base 16px, which felt small); default face is Newsreader from the plain `@fontsource-variable/newsreader` build as the old app used (the `opsz.css` build rendered smaller at the same size); handwriting faces are Caveat and Patrick Hand (Aa panel). The writing bar shows context rows for tables, links and lists. Not yet checked: dark cards, the pinned settings list on a long page, the writing-bar link and list rows in a real note.


**Breadcrumb, lists, drag, transitions (2026-12-06).** The note header and folder pages show a path breadcrumb (`Fiction / The Salt Road / Chapter 1`, PassUI Breadcrumb, `px-0`, capitals kept, each folder crumb opens its list; `trailOf` in `notebook.ts`); the back chevron survives only on pages with no folder path and on phones. Editor lists: `flex flex-col gap-px`, no item margins, item line `--li-leading` = Spacing leading minus 0.2 (min 1.4), bullets indent 1em, checklist circle sits at `--box-top` minus 0.08em so it centres on the cap height; headings no longer double their margin (h2/h3 top = half the block gap, title has no bottom margin, the block after a heading is pulled in 0.4 of the gap). **Block drag** now uses pointer events in `drag-handle.tsx` (Lexical's native drag did nothing in the webview): drag the grip, an accent drop line shows, the first block (the name) never moves; a plain click still opens the menu (not yet tried with a real click). **Page transitions** were a blink because view transitions were disabled on desktop; now only the page rectangle (`data-navigation-surface`, `view-transition-name: app-content`) fades and rises while the window and sidebar stay still, copied from the old `app.css`; open/close of a note scale 0.995/1.005. **Open:** the Aa Style popup (`format-panel.tsx`) is called incomplete by the owner: missing features and not following the canvas design or the old Notables; the old app's labels are Text style, Title, Heading, Subheading, Body, Quote, Monospaced, bulleted/numbered/checklist, bold, italic, underline, strikethrough, highlight, subscript, superscript, link, alignment left/center/right/justify, and the old editor theme is in `~/pherus/notables/packages/pluraliti/src/editor/editor-theme.ts`. Find or draw the board first (the canvas only shows the Aa button).

## Known gaps and gotchas

- Hidden headings: starter notes only seed into an empty notebook; an existing notebook keeps old text (no `##` markers) until each note is edited.
- The CSP was only verified in a `tauri/custom-protocol` build; the debug binary uses Vite so CSP does not apply there. Editor (photo, clip, tag) under CSP not fully verified.
- Dark-mode tag and summary colours are written but not looked at. Reduce Motion and coarse pointer cannot be checked with WebKitWebDriver.
- Biome reports a few `noDescendingSpecificity` warnings in `globals.css` (tags and formula cells); they are warnings.
- The app's artifact store for the sealed notebook is the truth; the mirror is derived and rebuilt.

## Where things are

`notes/src/features/notebooks/` sidebar, tree, cards, tags, recents, `notebook.ts` (data parsing for cards and bands) · `notes/src/features/document/` editor, toolbar, format panel, summary band, numeric cells, typography · `notes/src/lib/` `sheet.ts`, `tag-hue.ts`, `platform.ts` · `notes/src-tauri/src/core/` `mirror.rs`, `markdown.rs`, `starter.rs`, `artifacts.rs` · `snapshots/` design canvas boards (follow these) · `tools/live-window/` the one window.
