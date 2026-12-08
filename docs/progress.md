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
- Editor (`packages/kernel`): Lexical, slash menu, Aa popup, tables with resize/grips/formulas, image galleries, audio, ink, link cards.
- App (`notes/src`): sidebar and gallery with manual arrangement, note cards per kind (`note-text.ts` parses budget/countdown/secrets/grid/tags), Details popup (Versions, Outline, Publishing placeholder), Tags, Search, connections graph, template picker, Recently deleted, Settings > Security.
- Code layout notes: `notebook.ts` holds schemas, queries and mutations; `note-text.ts` holds pure text parsers; cache refreshes go through `refreshNotebook`, `refreshDerived` and `refreshAfterExternalEdit`; use `useConcealed(note)` wherever a sensitive note's content could show.

## Open

- **Lag**: cold note open stalls 300-500ms and frame gaps of 150-230ms remain. Focus-refresh scoping was just narrowed but not re-measured. Do not switch runtimes or redesign animations without evidence.
- **Sensitive notes**: titles still listed; live cleanup of an already-mirrored note unverified in the window; extra locks, synced-folder detection open.
- **Not started**: publishing/hosting, spec 0004 remotes and sync, audio recording repair, ChromeOS capture, optional AI, ordinary-text calculations, mobile and narrow-window motion qualification, large-graph layout.
- **Unreproduced**: Lexical "active editor state" error.
- **Owner visual acceptance pending**: header folder/name control, Details popup, folder gallery, graph, template picker, link card, Trash.
- **Refactor queue**: split `toolbar.tsx`, `table-grips.tsx`, `artifacts.rs` (tests out); shared Rust `visible()` filter for the repeated `!a.sensitive` checks.
