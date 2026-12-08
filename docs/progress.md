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
- **Unreproduced**: Lexical "active editor state" error.
- **Owner visual acceptance pending**: header folder/name control, Details popup, folder gallery, graph, template picker, link card, Trash.
- **Refactor queue**: `artifacts.rs` is 986 lines (tests moved to `core/artifacts/tests.rs`); `Artifact::feeds_views()` is the one rule for sensitive items in search, graph and connections.
