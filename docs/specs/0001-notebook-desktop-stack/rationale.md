# 0001. Rationale and options

## Context

> ⚠️ Premise note: your scope and first answers described notes as markdown files, but you then asked for an editor with a freeform canvas where you can type, write, and draw. Those two cannot both be the stored format: a drawing and its position on a canvas do not fit in plain markdown. This spec treats the stored note as a document tree with markdown as an export. This changes scope features 3, 11, and 12, which still say markdown.

Notables is a private, encrypted notebook for one person. It must work offline with no account, on Linux, macOS, and Windows first, with mobile later. Every note sits in a `.notes/` folder that the person may point at any synced folder (iCloud and similar). The core structures, storage, access, indexing, and crypto belong in Rust, and React is the UI layer.

The project today is a Tauri 2 scaffold with React 19, TanStack Router and Query, Tailwind 4, and PassUI, plus a prototype sidebar you decided to discard. You asked that the project stay as two code areas, `src-tauri` and `src`, and stay clean.

The editor must feel better than Apple Notes and behave like an infinite canvas where a person can type, write, and draw. Lexical, which you named, is a text editing engine. A search of its 40 published packages found no canvas, ink, or drawing support.

The forces: privacy (the UI should never be able to read the folder directly), a slim and fast app, a foundation small enough for one person to hold in their head, and a schedule that cannot afford a large new dependency fight on the editor.

## Options considered

### Option 1: One Tauri crate with a clean internal core, Lexical for text, our own canvas layer

All Rust code in `src-tauri`, with real logic in a `core/` module that never imports Tauri. Lexical handles text blocks. Our own thin canvas layer handles pan, zoom, ink, and placing blocks.

**Pros**:
- Matches your instruction: two code areas, nothing extra.
- Full control of the canvas feel, and no large dependency to style.
- The no `tauri` rule in `core/` keeps a later extraction possible.

**Cons**:
- We build and maintain the canvas layer ourselves.
- `core/` cannot be tested without the Tauri toolchain, and the separation is only a convention.

### Option 2: Tauri with a Cargo workspace and a separate core crate

A `notes-core` crate holds all logic, and the Tauri crate is a thin shell. Same UI as Option 1.

**Pros**:
- The compiler enforces the boundary, so `core` truly cannot touch Tauri.
- Core is easy to test alone and reuse in a command line tool, mobile, or a web build.

**Cons**:
- Two crates and a workspace file, which you explicitly did not want.
- More setup than a one person notebook needs on day one.

### Option 3: Tauri with Lexical and an embedded whiteboard library (tldraw or Excalidraw)

Use an existing whiteboard for canvas notes and keep Lexical for text notes.

**Pros**:
- The fastest route to a working pen and canvas.

**Cons**:
- Large dependency with its own state and look, hard to bend to an Apple style design.
- Two different editors in one product, with text and canvas notes feeling different.
- Its scene format becomes part of your stored note.

### Option 4: Electron with a Node core

Keep the same UI with a JavaScript core.

**Pros**:
- One language across the app.

**Cons**:
- Contradicts the decision to put the core in Rust.
- Much larger app and memory use, against the slim, small goal.

## Rationale

Option 1 is chosen because it fits the forces directly. You asked for two code areas, so the Cargo workspace in Option 2 is out, even though it enforces the boundary better. The cost is accepted knowingly: the boundary is a rule backed by tooling in feature 2 instead of the compiler. If mobile or a command line tool later needs the core alone, extracting `core/` into its own crate is a mechanical move because it already imports nothing from Tauri.

The embedded whiteboard in Option 3 would be faster to start, but your goal is an editor better than Apple Notes with a native feel, and a large whiteboard library fights that. Lexical has no canvas, so the canvas layer is ours regardless. Putting text blocks in the DOM and ink on a Canvas 2D layer keeps the parts that browsers do well (selection, input methods, screen readers) and spends our effort only on pan, zoom, and strokes.

On the call path you asked for what Tauri does natively, and that is what this uses. Commands, channels, and events cover request and reply, streams, and notices. The only addition is a typed client module with hand written types, because `tauri-specta` is still pre release for Tauri 2. You said to pick whichever avoids another crate, and this does.

SQLite with FTS5 under SQLCipher is chosen over a separate search engine because a notebook needs one encrypted, rebuildable file, not a second store to keep consistent and encrypted. The index being disposable also means it can never be the only copy of a note.

Encryption itself is left to feature 4 on purpose. Putting key custody in a stack spec would merge two decisions, and the key model deserves its own deliberate record.

## References

**Project sources**:
- `package.json`, `src-tauri/Cargo.toml`, `src-tauri/tauri.conf.json`, `vite.config.ts` (the stack already in place).
- `docs/scope/scope.md`, features 1 to 5 (Tracer Bullet build approach, foundation order).
- `PRODUCT.md` (platform and positioning, partly out of date).

**Practices & standards**:
- Monolith first: one deployable unit, extract only when forced.
- Thin command handlers and logic kept free of the framework, so the core stays testable and movable.
- Least privilege: the UI gets no direct file access, and a real Content Security Policy is set.
- Rebuildable derived data: an index is never the only copy of the truth.
- Prefer native framework mechanisms over generators and pre release dependencies in a foundation.

**Links** (web verified only):
- Lexical releases (v0.53.0 marked Latest): https://github.com/facebook/lexical/releases
- Lexical packages (40 packages, no canvas or drawing): https://github.com/facebook/lexical/tree/main/packages
- notify on crates.io (9.0.0, published 2026-11-21): https://crates.io/api/v1/crates/notify
- rusqlite on crates.io (0.43.0, published 2026-11-15): https://crates.io/api/v1/crates/rusqlite
- rusqlite SQLCipher features (`bundled-sqlcipher`, checked on 0.40.0): https://docs.rs/crate/rusqlite/0.40.0/features
- chacha20poly1305 on crates.io (0.11.0, published 2026-06-28): https://crates.io/api/v1/crates/chacha20poly1305
- keyring crate docs (3.6.3): https://docs.rs/crate/keyring/3.6.3
- tauri-specta (pre release 2.0.0 rc line): https://github.com/specta-rs/tauri-specta
- Tauri 2 commands, events, and channels: documented at v2.tauri.app, link not fetched in this check, so not verified.
