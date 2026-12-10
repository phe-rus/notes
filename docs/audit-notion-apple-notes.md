# Gap audit: Notables against Notion and Apple Notes (2026-12-10)

How this was done: the slash menu, Insert menu, note row actions and settings were read in the code and several screens driven in the live window (Ctrl+F in a note, the note header, the Insights menu). "Missing" means not found in the code and not reachable in the window. Nothing here is a guess about the future: each line is something a person can or cannot do today.

## What Notables already does at least as well

Local-first sealed notebook with readable mirror, history with branches, trash with restore, locked and sensitive notes, tags with search, wiki-style note links and a connections graph, calendar with repeating events and reminders, templates, galleries, audio with transcription, ink drawing, link cards, columns, toggles, callouts, tables with formulas, a note calculator, and now a full spreadsheet (formulas, cross-sheet, dates, filter, rules, drop-downs, charts, CSV), Books with reader and audio, kid mode, publishing placeholder.

## Missing against Apple Notes (ranked by how often people reach for it)

1. **Find in note** (Ctrl+F). Confirmed missing in the window. Every person expects this. Small.
2. **Duplicate a note.** Not in the note actions. Small.
3. **Smart folders** (a folder defined by tags or a rule, e.g. "all notes tagged #bills"). Tags and search exist, so a saved search that shows as a folder is the missing piece. Medium.
4. **Scan a document / photo to text** (camera, OCR). Needs camera and OCR; a desktop build can import an image and read its text. Large; platform dependent.
5. **Quick note from anywhere** (a global shortcut that opens a small capture window). No global shortcut exists. Medium; needs the Tauri global-shortcut plugin and a second small window.
6. **Attach any file** (PDF, doc) with a preview. Images and audio exist; arbitrary files do not. Medium.
7. **Print** a note. PDF export exists; a print path through it is small.
8. **Pin to top inside a folder, sort options, view as list or gallery** exist; **move many notes at once** and **keyboard shortcuts list** were not checked.
9. **Shared folders, collaboration, mentions of people.** Deliberately out of scope until remotes exist (spec 0004). Do not build before sync.
10. **Handwriting to text (Scribble).** Ink exists; recognition does not. Large.

## Missing against Notion (ranked)

1. **Database properties.** Folders only have text, number, date and checkbox. Missing: select, multi-select, status, URL, person, files, created/edited time, relation, rollup and formula properties. This is the base of almost everything Notion is used for. Large, but it is the one that makes folders into real databases. Reuse the new formula engine for formula properties.
2. **Database views.** Only the list, card and table looks plus a text filter. Missing: saved views per folder, sorting by property, filter by property, group by, board (kanban), calendar view of a date property, timeline. Large; depends on 1.
3. **Page icon and cover image.** The note header has neither (confirmed in the window). Small to medium and very visible.
4. **Math equations** (LaTeX blocks and inline). Not present. Medium; needs a renderer library, which may not install offline.
5. **Embeds:** video, PDF, web bookmark with preview exists as link card; embedding a video or a PDF inside a note is missing. Medium.
6. **Synced blocks and linked database views** (the same content in two places). Missing. Large; skip until the model needs it.
7. **Buttons, templates with variables, automations.** Templates exist; buttons and automations do not. Medium to large.
8. **Table of contents block.** There is a contents rail; a block you place inside the note is missing. Small.
9. **Import** from Notion export, Evernote, Apple Notes, Markdown folders. No import feature found. Medium; Markdown folder import is small and the most useful for new users. Export is PDF only; Markdown, HTML and CSV exports are missing (the notebook folder already holds readable Markdown, so "show in folder" may be enough).
10. **Comments, mentions, sharing links, permissions, AI.** Out of scope for now (sync, accounts, optional AI later).
11. **Web clipper.** Missing; depends on a browser extension. Skip.

## Recommended order

1. Quick wins in one batch: find in note, duplicate note, page icon and cover, table of contents block, print. (Done 2026-12-10 except print: see docs/progress.md.)
2. Database properties (select, multi-select, status, URL, created/edited time, formula).
3. Database views (saved views, sort and filter by property, board, calendar).
4. Smart folders (a saved search shown as a folder).
5. Markdown folder import, then file attachments with preview.
6. Math equations and embeds if offline packages allow.
7. Quick note global shortcut.

Not recommended yet: collaboration, synced blocks, automations, web clipper.
