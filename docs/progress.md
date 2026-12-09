# Progress and where to resume

Last updated 2026-12-08. Read this first. Specs in `docs/specs` say what to build; `docs/scope/scope.md` has the staged plan. The full dated history of owner corrections and verification notes is in `progress-archive.md`; search it before redoing a design decision, since many screens were rejected and rebuilt.

## Rules the owner set

- Feel and UI before core; keep planning light; security must feel seamless. Build more, verify less.
- Real desktop window only, and only one (`tools/live-window`: `start.sh`, `look.ts`). Never a second window with different data, never Chrome, never write or run tests.
- PassUI parts only (`@passui/react`, tokens). Read the canvas board in `snapshots/` and `note-editor.tsx` before changing a screen. Apple Notes is the reference: icons over words, compact, one rhythm, small explicit corners.
- No Python. Edit with the editor tools, `sed` or small `bun` scripts.
- Sync "just works": one switch, no device lists or route choices.
- Commit at natural points; messages end with the `Co-Authored-By` line.

## How to run

- Frontend: `bun run dev` in `notes/` (Vite on :1420). Desktop: `cargo build` in `notes/src-tauri`, then `tools/live-window/start.sh`; UI edits hot-reload.
- `NOTABLES_HOME=<dir>` (debug only) moves config and notebook. Real notebook: `~/Documents/notables` (readable mirror) with the sealed store in `.notes/`; key in the OS keychain.
- Checks: `bunx biome check --write src` and `bunx tsc -b` in `notes/`; `cargo check --offline -j1` in `notes/src-tauri`.

## Built

- Core (Rust, `notes/src-tauri/src/core`): sealed store, keychain key and recovery words, hardening, starter notebook, two-way readable mirror (`mirror.rs`, `markdown.rs`), history with branches, trash with batch restore, Private switch (no readable copies), sensitive notes (hidden from list text, search, graph, connections, mirror; Reveal gate in the note route).
- Editor (`packages/kernel`): Lexical, slash menu, Aa popup, tables with resize/grips/formulas, image galleries, audio, ink, link cards, note-text calculator (`utils/calculator.ts`, `calculation-plugin.tsx`: a line ending in `=` offers its result, Tab/Enter accepts; reads lines above for named values, `1 USD = 3,700 UGX` rates, totals, loan payment/interest/debt payoff; kernel must be rebuilt (`bun run build` in packages/kernel) for the app to see changes).
- App (`notes/src`): sidebar and gallery with manual arrangement, note cards per kind (`note-text.ts` parses budget/countdown/secrets/grid/tags), Details popup (Versions, Outline, Publishing placeholder), Tags, Search, connections graph, template picker, Recently deleted, Settings > Security.
- Code layout notes: `notebook.ts` holds schemas, queries and mutations; `note-text.ts` holds pure text parsers; cache refreshes go through `refreshNotebook`, `refreshDerived` and `refreshAfterExternalEdit`; use `useConcealed(note)` wherever a sensitive note's content could show.

## Scale check, 2026-12-08 (live window, scratch notebook; seeded book deleted afterwards, it sits in Recently deleted)

Seeded 40 chapters of ~1,500 words plus one 60,000-word chapter (65 items, ~75k words).
- Storage: no database. Search is an in-memory prefix index (48ms query over 65 notes). `.notes/` was 2.4 MB against 904 KB of readable copies: current note bodies are sealed as plain Lexical JSON; only version history (gzip) and imported images are compressed.
- **Light list (built 2026-12-08)**: `Artifact` now serialises through one wire shape in `core/model/artifact.rs`: `text` is cut at 8,000 characters, with `tags`, `words` and `truncated` worked out from the full text, and sensitive notes send nothing. Every command that returns an artifact gets this, so none can forget. Book-scale list payload fell 679 KB to 342 KB (65 items; chapters of ~9 KB are only trimmed to 8 KB, so the saving is largest for long notes). The note summary band hides on truncated notes rather than show wrong totals. Autosave now merges the saved row into the cache and refreshes only search/graph/connections, instead of refetching the whole list on every save (verified by reading the code; IPC call counts cannot be observed from the page). Remaining lever if lists must shrink further: lower the cap, or send previews only and load card faces on demand.
- Saves: 1,500-word chapter create+save 60-100ms (creeping up with notebook size); 60k-word save 927ms. Reading that chapter's body 498 KB took 351ms.
- Writing: typing in the 1,000-paragraph chapter was fine (keystroke to frame median 24ms, worst 47ms).
- Opening the 1,000-paragraph chapter: ~1.6s to ready, one 1.4s frozen frame, no virtualization. A realistic chapter (1,500 words) opens in the normal 300ms range; very long single notes are the weak case.
- Not built: Books (feature 26 has no spec; `features/books` is empty), reading mode, listening, permanent erase in Recently deleted, storage-usage display (feature 24), word and size limits.

## Open

- **Page motion (rebuilt 2026-12-08)**: view transitions are gone (router option and CSS removed). `lib/page-transition.ts` animates the one `<main>` surface with WAAPI, transform and opacity only, using a closed-form damped spring (response/damping) sampled into keyframes. Note open grows from the pressed card's rect (response 0.42, damping 0.84, about 0.6% overshoot, settles ~500ms); going back brings the page underneath forward (0.97 to 1); section swaps and Settings are short critically damped fades. Measured in the live window with rAF gaps: slow-frame time per navigation fell from ~1.5-2.2s (view transition) to ~0.15-0.7s; single worst frames remain ~160-290ms on note open, which is the editor mount, not the animation. Mid-flight transform samples confirmed the spring path and a clean rest state. Not yet checked by the owner visually or on a narrow window. Tried deferring the editing tools (slash, drag handle, toolbars, table grips) to idle steps after first paint: no measurable change (slow time 360-750ms vs 384-690ms), so it was reverted. Open timing in the live window: the click handler runs ~90-117ms synchronously (route render, size-independent), then main-thread work continues until the editable area exists at ~280-310ms warm (400-725ms cold). Next step needs a real profiler or temporary User Timing marks around initialState, LexicalComposer setup and the route shell; do not guess.
- **Sensitive notes**: titles still listed; live cleanup of an already-mirrored note unverified in the window; extra locks, synced-folder detection open.
- **Not started**: publishing/hosting, spec 0004 remotes and sync, audio recording repair, ChromeOS capture, optional AI, mobile and narrow-window motion qualification, large-graph layout.
- **Unreproduced**: Lexical "active editor state" error. Audited 2026-12-09: every `$` helper and node method in `packages/kernel` runs inside `editor.update`/`read`/`editorState.read` or a command handler (the one doubt, `continueWriting` inside the `editor.focus(callback)` callback, runs in `$onUpdate` and works: Enter on a gallery moved the caret with no error). A stress run (rapid note switching, typing, back/forward, with `console.error`, `error` and `unhandledrejection` hooked) captured nothing. If it shows again, the page error boundary has a "Show error" toggle: note the text and what was being done.
- **Owner visual acceptance pending**: header folder/name control, Details popup, folder gallery, graph, template picker, link card, Trash.
- **Refactor queue**: `artifacts.rs` is 986 lines (tests moved to `core/artifacts/tests.rs`); `Artifact::feeds_views()` is the one rule for sensitive items in search, graph and connections.

- **Slow note open, measured 2026-12-09 (no code change)**: in the production bundle served on :1420 (`vite build` + `vite preview`, debug Rust binary), opening any note, even a 10-word checklist, blocks the main thread ~0.8-1.4s on this memory-starved Chromebook VM (host reports ~300 MB free, so absolute times drift ±400ms run to run; only back-to-back A/B comparisons mean anything). Length adds little: 677 words ~1.15-1.4s, 5,200 words ~1.75-1.9s (~0.1 ms/word). Lexical itself is not the cost: `initialState` ~1ms, root set ~15ms, first update ~50-95ms. Turning off 15 editor plugins (hashtag, table, slash, toolbars, outline, references...) changed nothing beyond noise. The Rust body read is ~30ms. JS builtins (JSON, RegExp, filter, sort, getBoundingClientRect) total ~120ms per open. The app shell is the fixed cost: `NotebookSidebar` (with the page inside it) commits 3 times before the editor shows, 50-240ms each, plus the note commit ~50-140ms. Tried delaying `visit()` so Recents does not redraw during the open: no measurable gain, reverted. Next lever, not yet tried: stop the shell re-rendering on navigation (stable props or `memo` for the tree, Recents and tags, which now receive a fresh `useNotebook()` object every render), then re-measure A/B with 4+ runs each. Needs a quiet machine; a real profiler (WebKit inspector) would settle it.

- **Shell re-render lever tried, 2026-12-09 (not yet measured)**: `useNotebook()` now returns a memoised object (changes only with artifacts, selection, editing id, folder, visits, pending flags), `NotebookLibrary` is `memo`, and its `onHide` is a stable callback, so the Library, Recents, Tags and tree should no longer redraw for unrelated shell commits. Typecheck and biome pass. Still needs a back-to-back A/B note-open timing in the live window; selection changes still redraw the Library once, by design (active highlight).
- **A/B of the shell memo, 2026-12-09 (live window, Vite dev, warm, 2 notes, 7 warm opens per run)**: click to editable median ready: old 176 and 150 ms, new 163, 159 and 150 ms; slow-frame time old 159/132, new 146/142/130. No difference beyond noise (±25ms). The memo stays (it is correct and harmless) but it is not the fix; first open after reload is 520-770ms either way. Harness: `/tmp/.../ab.ts` style, rAF gap sampler plus poll for `[contenteditable=true]`. Next lever needs a real profiler.

## RESUME HERE: persona fit test (started 2026-12-09)

Owner's task: empty the scratch notebook, fill it as real people would use it, and judge whether Notables is useful for each, listing gaps. Personas: office worker (plans, budgets, receipts, reminders, calendar, minutes, trips, bookings, payments, debts), developer, writer, world-building/light-novel writer, manga artist, researcher, mechanic, student, school kid, HR officer, police officer, banker, tailor, shopkeeper.

- Scratch notebook only: `/tmp/notables-live/notebook` (live window via `tools/live-window`). Never touch `~/Documents/notables`.
- Done: all old notes deleted (they sit in Recently deleted).
- Method: write realistic `.md` files in the mirror folder (one folder per persona), then trigger `sync_from_files` or refocus the window; check whether new files/folders are picked up (mirror inbound may only cover edits to existing notes; if so, create via `create_artifact` and `update_artifact_body`). Drive the window with `/tmp/.../win.ts` style script: `window.__TAURI_INTERNALS__.invoke(cmd, args)`, args are top-level (`delete_artifact` takes `{id}`).
- Then: look at each persona in the window, write per-persona verdict and gaps below, commit.

### Findings (fill in per persona)

**Seeder built**: `bun tools/live-window/seed.ts [Persona]` loads `tools/live-window/personas/<Persona>/**/*.md` into the live scratch notebook (creates folders/notes via commands, then the mirror importer reads the markdown). After seeding, reload the window (`location.reload()`), because raw commands bypass the query cache. Delete all first with `invoke("delete_artifact",{id})` per top-level item; args are top-level, not under `args`.

**1. Office worker (seeded: minutes, weekly to-do, budget, receipts, debts, bills, trip, bookings; viewed 2026-12-09)**
- Works: folders with note previews, tags (#budget, #debts...), table with auto "At a glance" totals (Planned 2,790,000 / Spent 2,308,500, correct), checklists, breadcrumb.
- Gaps: dates are plain text, so no reminders or calendar anywhere (to-do "Friday", bill "due 15 Dec", flight 16 Jan never notify or show on a calendar); the glance band shows "465,000.0 average" (average of a money column is noise, and the ".0" is odd); no per-person debt total, no overdue marker on unpaid bills; receipts are text only (photo attach exists via image blocks but nothing links a receipt to a payment); no minutes template with attendees and actions rolled up across notes.
