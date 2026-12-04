# 0001. Build Notables as one Tauri app with a Rust core and a Lexical canvas UI

**Date**: 2026-12-02
**Status**: Proposed

## Summary

Notables is one desktop app made of one Rust program (`src-tauri`) and one React web UI (`src`). The Rust side owns everything that matters: the `.notes/` folder, encryption, the search index, and file watching. The React side only draws the screen and asks Rust for things. Notes are edited with Lexical for text, plus our own small canvas layer for drawing and free placement. This keeps the app small, private, and the same on Linux, macOS, and Windows, with mobile possible later.

## Decision

**Chosen option**: Option 1: One Tauri 2 app, one Rust crate with a clean internal core, Lexical for text, and our own canvas layer.

The app is one Tauri project with two code areas, `src-tauri/` (Rust) and `src/` (React), with no extra crates or services. Since 2026-12-05 it lives at `notes/` inside a monorepo, and [spec 0005](../0005-repo-and-code-structure/index.md) owns the repository layout and the code structure. All file, crypto, index, and sync access lives in Rust. React reaches it only through Tauri commands.

**Slice 1 is text only.** The first slice (scope feature 6) ships Lexical text notes. The canvas layer (free placement and ink) comes in a later slice, so the tracer bullet never waits on it. The stored format still allows canvas items from day one (see feature 3).

**Implementation skills**: none installed yet. The search was stopped (see Follow-up).

## Proposed stack

| Layer | Choice | Reason |
|---|---|---|
| App shell | Tauri 2, one app, desktop first (Linux, macOS, Windows) | Already scaffolded. Small binary, uses the system web view, and Tauri 2 can target mobile later. |
| Rust core | One crate, `src-tauri`, Rust edition 2024 on stable (1.96 installed) | One project, as you asked. The crate already builds as `staticlib`, `cdylib`, and `rlib`, which mobile needs. |
| UI language and build | TypeScript (strict), React 19, Vite, Bun | Already in the project. The UI holds screens, not business logic. |
| UI routing and data | TanStack Router and Query, wrapping Tauri calls | Already in the project. Query caches Rust results and refreshes them when Rust sends an event. |
| Styling and components | Tailwind 4 and PassUI, OS aware | Already in the project. Visual direction is decided in feature 5. |
| Text editor | Lexical (current v0.53.0), used for text blocks | Lexical is a text engine with no canvas, so it is used for what it is good at: typing and formatting. |
| Canvas and ink | Our own layer: text blocks as DOM items placed with CSS transforms, pen strokes on a Canvas 2D layer, pointer events with pressure | Gives the infinite canvas feel. DOM keeps text selection, input methods, and accessibility working. Stays slim, no WebGL. |
| Call path React to Rust | Tauri commands (`invoke`) for request and reply, a Tauri `Channel` for streams (indexing progress, search results), Tauri events for short notices (the folder changed) | This is Tauri's native mechanism, no extra layer. |
| Types across the boundary | Generated from Rust with `tauri-specta` into `src/lib/bindings.ts` (revised 2026-12-05, see spec 0005). Hand written client and round trip test stay as the fallback. | Two languages that must agree are safer with generated types. The version is pinned exactly. |
| What a note is on disk | A document tree (text blocks, drawings, placed items) stored encrypted inside `.notes/`. Markdown is an import and export, not the stored truth. | Needed so drawings and canvas layout survive. Exact layout is decided in feature 3. |
| Index and search | SQLite with FTS5, encrypted with SQLCipher, through `rusqlite` (`bundled-sqlcipher`, and the vendored OpenSSL option on Windows). One file, always rebuildable from `.notes/`. A startup check asserts FTS5 is compiled in. | One embedded engine covers metadata, links, and full text search. Rebuildable means it can never be the only copy of anything. |
| Where the index lives | Per device, in the app local data folder, keyed by notebook id. Never inside the synced `.notes/` folder. | Two devices would otherwise overwrite one SQLite file, and its WAL side files sync badly. |
| Text for search | Rust extracts plain text from the stored document itself, so a rebuild needs no UI. | The index must be rebuildable with the app closed to the UI. |
| Notebook location | The user picks the folder with a Rust side picker. The path is saved, unencrypted, in the app config folder. Default is `~/notables/` with `.notes/` inside (lowercase, revised 2026-12-04). A chosen folder inside a synced location keeps the readable mirror off (spec 0002, AC-17). | The UI gets no file plugin, so the choice and its memory both live in Rust. |
| Session state | `AppState` (managed by Tauri) holds a session: no notebook, locked, or unlocked with keys and index. Commands against a locked session return a typed `Locked` error. | Gives first run and reopen one clear state machine. |
| Write order | The note file first, written atomically (temp file, rename, flush to disk). Then an index job. If indexing fails it is logged and queued for rebuild. | The files are the truth and the index never is. A crash mid write leaves the old note intact. |
| File watching | `notify` 9.0.0 with debouncing. It ignores the app's own writes and temp files, and falls back to polling on iCloud and network folders. Rust sends one `notebook://changed` event with the changed ids, and the UI refreshes the matching Query keys. | Synced folders produce partial writes, renames, and echoes of our own saves. |
| Encryption and keys | Feature 4 decides the real design. For slice 1, a small `KeyProvider` interface in `core/crypto` hands out a random 32 byte index key held in the OS keychain, with a development key file only in debug builds. Candidates noted for feature 4: RustCrypto `chacha20poly1305` 0.11 with `argon2`, and the `keyring` crate. | Slice 1 must open an encrypted index, so a key source is needed now, and feature 4 can replace it without touching the index. |
| Background work | Tauri's async runtime. Disk and crypto work run on a blocking thread pool. One dedicated writer thread owns the SQLite write connection and takes jobs over a channel. Reads use a small pool of read connections in WAL mode, each with the key set. | Keeps the UI thread free. One writer does not mean one connection. |
| Errors and logs | One Rust error type (`thiserror`). The UI gets an error code and a short message, and messages never contain paths or note text. `tracing` writes to a daily rotating file in the app log folder. Logs never contain note content. | Predictable error screens, and private by default. |
| Window and app config | Title "Notables", default size about 1100 by 760, minimum about 480 by 360. Drag and drop is handled deliberately, not by default. One app instance only, through `tauri-plugin-single-instance`. | Two copies would contend for the same encrypted index. |
| Bundle identifier | `org.pherus.notables`, settled before feature 4 stores any keychain item. | It cannot change after release, and keychain entries and the data folder depend on it. |
| Cargo and packages | Rust edition 2024. Add `rusqlite`, `notify`, `thiserror`, `tracing`, and `tracing-appender` for slice 1, and add the crypto and keychain crates only in feature 4. Keep `tauri-plugin-opener` for external links, remove `tauri-plugin-fs`. On the UI side pin every Lexical package to one exact version, and add vitest. | All Lexical packages must share one version. A builder should not guess the dependency list. |
| Type drift test | Shared JSON fixtures that both a Rust test and a vitest test read for every command and payload. | Catches drift in both directions without needing web view libraries in CI. |
| Account, backend, hosting | None in this slice | No sign in is a product rule. The web platform on Cloudflare is deferred. |
| Packaging | Tauri bundler for each desktop OS | Already configured. Auto update is deferred. |

**Code layout (the rule that keeps it clean):**

The layout moved to [spec 0005](../0005-repo-and-code-structure/index.md) (2026-12-05). In short, the app is `notes/` in a monorepo:

```
notes/src-tauri/src/
  lib.rs  main.rs  commands.rs  state.rs   # the only files that import `tauri`
  error.rs  device.rs  storage.rs
  features/       # one plain Rust file per area: notebook, note, folder, search,
                  # security, sync, history, publish, capture, ai
notes/src/
  routes/  components/  lib/
  features/<area>/   # screens and queries, mirrors the Rust features
                     # (the one editor lives in packages/kernel/src/document)
```

Two rules hold this together: feature files never import `tauri`, and `commands.rs` holds no logic. React code never calls `invoke` directly; it uses the generated bindings through each feature's file. The module name `core` is not used, because it shadows Rust's own `core` crate.

**Access rule:** the UI gets no direct file access. Remove `tauri-plugin-fs` and the sample `greet` command from `Cargo.toml`, `lib.rs`, and `capabilities/default.json` together.

**Threat model, stated plainly:** the UI does receive decrypted note content, and the web view can call every command we register. So the real boundary is the permission list, not the absence of a file plugin. Rewrite `capabilities/default.json` to the minimum (`core:default` only), give each of our own commands its own permission through an app command manifest, and scope all of it to the `main` window. State in the build whether developer tools are enabled in release builds (recommended: off).

**Content Security Policy** (it is `null` today). Starting point:
`default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src ipc: http://ipc.localhost; font-src 'self' data:`
In development only, also allow the Vite hot reload socket (`ws://localhost:1420`). Inline styles are needed because Tailwind and Lexical inject them. Blob and data images are needed for attachments and decrypted images.

## Consequences

**Positive**:
- One project to build, test, and understand, with a clear line between logic (Rust) and screens (React).
- Only Rust touches `.notes/`, and the UI has no file plugin. A compromised UI can still call our commands and see decrypted notes, so the permission list is what limits the damage.
- The index is disposable, so a corrupt or lost index never means lost notes.
- Staying on Tauri's native call path means no extra generator to maintain.

**Negative / tradeoffs**:
- With a single crate, `core/` cannot be compiled or tested without Tauri's build tools, and it is not directly reusable by a command line tool or the web platform. The no `tauri` import rule keeps it extractable later, but nothing enforces that rule except tooling we add in feature 2.
- We own the canvas layer: pan, zoom, ink smoothing, hit testing, and undo across text and ink. This is real work, and the main schedule risk of the product.
- Hand written TypeScript types can drift from Rust. The round trip test is the only guard.
- SQLCipher through `bundled-sqlcipher` makes the first build slower and the binary larger. Windows needs the vendored OpenSSL option (a C toolchain and Perl). Take care that no other crate links a second OpenSSL, and prefer crates that use rustls.
- The keychain through the `keyring` crate needs a running Secret Service on Linux. Minimal desktops without one will fail, so feature 4 must plan a fallback now, because slice 1 needs a key.
- Ink on Linux is best effort. WebKitGTK reports pen pressure only partly and its Canvas 2D can be slow without GPU help, so ink needs a constant width fallback and a short spike before the canvas slice.
- The stored format being a document tree means plain markdown tools (Obsidian style) cannot read `.notes/` directly. Markdown export is the bridge.

**Neutral**:
- The existing prototype sidebar, placeholder routes, and `src-tauri/src/utils/storage-util.rs` are removed when slice 1 lands (or in the monorepo move of spec 0005).
- Text and canvas are one editor (spec 0005): one document of blocks, flow or free, in `packages/kernel/src/document`. The "canvas layer" above is that editor's layout and viewport code, not a second module.
- Mobile later uses the same crate and UI through Tauri 2 mobile targets. Folder access on mobile is a separate risk, handled in feature 9.

## Follow-up

- [ ] Rework scope feature 3: it still says "markdown files". The note format is now a document tree with markdown export. Run `/scope` to reconcile.
- [ ] Rework scope feature 12 (typed notes) and feature 11 (attachments): both assumed markdown. Re check them after feature 3.
- [ ] You mentioned a `@lexical/lab` folder. None exists on this machine or in Lexical's published package list. Tell me where it is, or whether you meant `lexical-playground`.
- [ ] Verify the Lexical release date: the check found v0.53.0 marked Latest, but the year was not shown.
- [ ] Verify the `keyring` crate version in feature 4: 3.6.3 is documented, and a 4.x line exists with a yanked release.
- [ ] Remove `tauri-plugin-fs` and `greet`, and set a Content Security Policy (feature 1 build, then feature 2).
- [ ] Feature 5 (design): you have a preferred design borrowed from Apple Notes. Bring the screenshots or reference there. I will ask for the source and will not guess one.
- [ ] Feature 4 must also decide where ink strokes and the canvas layout are encrypted relative to text, and the Linux Secret Service fallback.
- [ ] Feature 3 must fix a `schemaVersion`, a rule to keep and round trip unknown nodes (so older app versions do not drop newer content during sync), and how Rust reads text out of the stored Lexical JSON.
- [ ] The canvas slice (not yet on the scope) must decide: the world coordinate model and per note viewport, how strokes are stored and simplified, ink performance (cache finished strokes, draw only the live one), undo across text and ink, and whether one Lexical editor is mounted only for the focused block.
- [ ] Run `/scope` to add the canvas slice as its own feature, now that slice 1 is text only.
- [ ] Decide logging redaction (no `Debug` on content types, a `Redacted` wrapper), log rotation (daily, keep 7), and panic handling. Release builds abort on panic, which is safe only because writes are atomic.
- [ ] Name the Tauri event and channel strings and payloads in `lib/core`, and decide how a search stream is cancelled.
- [ ] Plan the CI matrix and how macOS and Windows get tested, since development is on Linux. List the Linux system packages the build needs.
- [ ] Check clipboard, drag and drop, and input method behavior in WebKitGTK, WKWebView, and WebView2, especially for pasted images.
- [ ] Confirm `#[cfg_attr(mobile, tauri::mobile_entry_point)]` stays on `run()` in `lib.rs`.
- [ ] Agent Skills (skills only, no MCP servers): you asked for them, but the search ran too long and was stopped before it returned. Run `npx skills find` for Tauri, Lexical, rusqlite, and Rust yourself, or ask me to retry later. Nothing is installed or declined.

## Rationale

Reasoning and options: see [rationale.md](rationale.md).
