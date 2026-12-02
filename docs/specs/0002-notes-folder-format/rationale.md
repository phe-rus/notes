# 0002. Rationale: the `.notes/` folder format and data model

## Context

> ⚠️ Premise note: the scope describes notebooks as "markdown files", and `.notes/` as a thin shell over them. Spec 0001 already moved the stored note to an encrypted document tree because drawings and canvas placement do not fit in markdown. You then asked for block level merge, which goes further: the stored note is now a CRDT document, not a plain tree. This spec follows that, and markdown stays an export. Scope features 3, 11, and 12 still say markdown and need rewording. Also, a "3 tries then recovery key" rule cannot be enforced on a copied folder, since an attacker can try offline without limit. Only key derivation cost and passcode strength protect an offline copy. That is for feature 4. This spec assumes feature 4 will fill in the key envelope and that the format only reserves its place.

Notables is a private notebook for one person, with no account, on Linux, macOS, and Windows, with mobile later. The notebook is one folder, `.notes/`, that the person may place on any synced path. The Rust core owns every file, and the UI never touches disk (spec 0001).

The forces that shaped the format:
- **Sync tools are dumb.** The app does not run sync. iCloud, a sync folder, or a zip does. They copy whole files, may deliver them late or out of order, and make their own "conflicted copy" when two devices write one path.
- **Copy and restore must just work.** You described zipping the folder, unzipping on a new device, pointing the app at it, entering a passcode, and seeing everything. So the folder must carry everything needed except the key, and nothing that belongs to one machine.
- **Privacy.** Titles, folder names, and kinds must not leak, so names are random and everything but a tiny marker is sealed.
- **Exact tree.** Folders, nesting, and your arrangement must look the same everywhere.
- **Block level merge.** You chose automatic merge of edits to different blocks.
- **Durability across versions.** A notebook outlives app versions, and an old app must not destroy what a new one wrote.
- **Failure.** Crashes mid write, partial syncs, and damaged files will happen. One bad file should cost one note.

Without a decision, feature 6 (the first note) would invent a layout, and every later feature (search, sync, attachments, history) would be built on it.

## Options considered

### Option 1: One CRDT document per note and folder, as a directory of snapshot plus per device update files

Each note and folder is a Yjs document. Its directory holds an occasional snapshot and small update files, each named by the device that wrote it. Loading means reading the snapshot and all updates. The tree comes from `parentId` and `position` fields in each item.

**Pros**:
- No two devices ever write the same file, so sync tools cannot create conflicts.
- Block level merge works for text, canvas items, and metadata with one mechanism.
- The editor already has an official Yjs binding.
- History and unknown data survive without a format change.
- A damaged update costs one edit.

**Cons**:
- Many small files and directories, so first open on a new device is slow for a large notebook.
- Files grow until compaction, and history keeps deleted content.
- A Yjs and `yrs` dependency for the life of the format.

### Option 2: One sealed file per note, rewritten on every save

Each note is one file holding the whole document. Merge, if any, happens when a sync tool makes a conflicted copy and the app combines the two.

**Pros**:
- Simplest to understand, copy, and debug.
- Far fewer files.
- Loading is one read.

**Cons**:
- Two devices saving the same note write the same path, which is exactly where sync tools make conflicts.
- Block level merge would need the app to detect and merge tool made copies, whose names and timing differ per tool.
- A damaged file loses the whole note.

### Option 3: One shared append only log for the whole notebook

All changes from all devices go into one growing log, replayed on open.

**Pros**:
- Compact and fast to replay.
- History is complete by nature.
- Easy to reason about ordering.

**Cons**:
- Every device writes the same file, so it conflicts with every sync tool.
- One damaged file loses the notebook.
- No way to open a single note without replaying everything.

### Option 4: Real directories mirroring the app tree, with markdown or YAML files

The on disk tree is the app tree. Names are plain or encrypted. Notes are text files with a metadata header.

**Pros**:
- Visible in a file manager and easy to browse.
- Works with other tools if names and files are plain.

**Cons**:
- Plain names leak titles. Encrypted names make browsing pointless.
- Moves and renames touch many paths, so two devices reorganizing collide.
- Cannot hold drawings, canvas layout, or block level merge.

## Decision rationale

Option 1 is the only one that satisfies both of the forces that pull against each other: sync tools that cannot merge, and your wish for automatic block level merge. Option 2 and 3 both require two devices to write one file, which is the exact failure the first force describes. Option 4 fails privacy and cannot store the canvas. Giving each device its own update files turns "merge" into "load every file", and Yjs updates are built to be applied in any order with the same result, so late or out of order delivery does not matter.

You asked for the exact tree you see in the app. Keeping the tree as real directories would have shown it in a file manager but broken the no shared writes rule on every move. Keeping it as `parentId` and `position` fields keeps the tree identical everywhere and makes a move one field edit that merges like any other.

Settled small calls and their runner ups are in the table in `## Feature design`. The main ones:
- **Yjs with `yrs`** over Loro and Automerge. Loro has a nicer tree model and is Rust first, but you would write and maintain the Lexical binding yourself on top of the canvas work that spec 0001 already calls the main risk. Automerge's binary format spec is still marked draft. Yjs has the only official Lexical binding and a widely used wire format. The cost is hand modelling the folder tree, which is small.
- **Metadata inside the note document** over a separate meta file. One merge mechanism, one set of files. The index holds a copy so lists never open every note.
- **Random 128 bit ids** over time ordered ids or readable slugs, so file names reveal neither creation time nor title.
- **Keep history, no garbage collection, with daily checkpoints**, so feature 13 is screens and a retention rule, not a format change. The price is disk.
- **Trash then tombstone**, since deleting a file outright lets an offline device bring the note back.
- **Nothing per device inside `.notes/`**, which keeps zip and unzip complete and safe to sync. Index rebuild is the price, and feature 16 measures it.

Your preference for one visible, exact tree was met by the fields, and your guess that markdown and YAML might be used was set aside because the canvas, ink, and merge cannot live there.

## Landscape check (CRDT libraries, run 2026-12-02)

A capped web check, with some pages blocked. Claims marked unverified were not confirmed.

| | Loro | Yjs with `yrs` | Automerge |
|---|---|---|---|
| Rust crate and version | `loro` 1.19.1, 2026-11-24 | `yrs` 0.28.2 per lib.rs (other sources showed 0.27.3 and 0.28.0, unresolved) | `automerge` 0.12.0, 2026-09-16 |
| Lexical binding | none found | official `@lexical/yjs` 0.53.0, targets Yjs 13 | none found |
| Movable tree | native | not native (unverified) | not native (unverified) |
| Format stability | 1.0 states a stable data format | Yjs v1 update format is a stable de facto protocol | binary spec marked DRAFT, last updated 2025-08-27 |
| History size | shallow snapshots drop old history; uncompressed 1.0 docs were about twice the old size | GC removes deleted content; size not measured | compaction collapses history into one chunk |
| License | MIT | MIT | MIT |

Not verified: crates.io page for `yrs`, the Loro JS version, Loro's encoding page, Lexical's Yjs 14 package, movable tree and rich text for Yjs and Automerge, and real file size numbers.

## References

**Project sources**:
- Spec 0001, the stack decision: document tree stored encrypted, per device rebuildable index, atomic writes, Rust owns files, Lexical editor
- `docs/scope/scope.md`, feature 3 intent and "done when"
- `PRODUCT.md`, local and private by default

**Practices & standards**:
- CRDTs for conflict free merge of concurrent edits
- Single writer per file for sync folders
- Write to a temp file, flush, rename (atomic replace)
- Tombstones to stop deleted items from returning
- Fractional indexing for ordered siblings
- Authenticated encryption with the header as associated data

**Links** (web verified):
- Lexical Yjs package: https://registry.npmjs.org/@lexical/yjs/latest
- `loro` crate: https://crates.io/api/v1/crates/loro
- `automerge` crate: https://crates.io/api/v1/crates/automerge
- `yrs` crate listing: https://lib.rs/crates/yrs
- Loro 1.0 announcement: https://loro.dev/blog/v1.0
- Loro movable tree: https://loro.dev/blog/movable-tree
- Loro rich text: https://loro.dev/blog/loro-richtext
- Automerge binary format spec: https://automerge.org/automerge-binary-format-spec/
- Automerge August 2026 update: https://automerge.org/blog/2026-august/
