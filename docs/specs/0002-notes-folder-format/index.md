# 0002. The `.notes/` folder format and data model

**Date**: 2026-12-02
**Status**: Proposed
**Revised**: 2026-12-04 (lowercase root, readable mirror, one docs folder, merged notebook.json, locked items; see AC-7, AC-15, AC-16)

## Summary

A notebook is one folder, `notables/`, holding two things: the readable folders and files you work in (a local mirror, off with the Private switch) and a hidden `.notes/` store that is the truth, like `.git/`. Only `.notes/` is sealed, synced and copied between devices. Inside it every note, folder and the settings are one kind of small encrypted document, stored as a snapshot plus tiny update files that each device writes only for itself. Because no two devices ever write the same file, a sync tool cannot create conflicts, and two people editing different blocks of the same note merge automatically. Only `notebook.json` is readable without the key. You can zip the folder, unzip it on a new device, point Notables at it, unlock it, and see the same tree in the same order.

## Requirements

**User stories**:
- As a notebook owner, I want to copy or zip `.notes/` to another device and open it there so that my notes are never trapped on one machine.
- As a notebook owner, I want edits made on two devices to merge without my action so that I never lose work to a sync conflict.
- As a notebook owner, I want my folders and their order to look identical on every device so that the notebook feels like mine everywhere.
- As a notebook owner, I want the stored data to say nothing about my notes without the key so that copying the folder gives a thief nothing.

**Acceptance criteria** (the contract, each independently checkable):
- **AC-1 (portable)**: A `.notes/` folder copied or zipped and unzipped to another path or machine opens with every note, folder, field, and attachment reference intact. The folder holds only relative paths and no device specific data.
- **AC-2 (exact tree)**: After closing and reopening, on the same or another device, folder nesting and the sibling order of folders and notes are identical to before.
- **AC-3 (no shared writes)**: A device only creates files whose names carry its own device id, or whose names are a keyed hash of the state they hold (snapshots), or temp files it later renames. A device only ever deletes files it created itself (its own update files once a snapshot on disk covers them, its own temp files) or files under a tombstoned id that it confirmed after the tombstone authenticated. It never rewrites or deletes another device's update file otherwise. Sync (spec 0004) adds two named exceptions: it may add verified copies of other devices' files it downloaded, under their original names, and it may drop a local copy of another device's update file that its owner deleted, once a snapshot that covers it is present locally. `*.hist` files stay on the device that wrote them in v1.
- **AC-4 (block merge)**: Two devices that edit different blocks, or different metadata fields, of the same note while offline both see both edits after their files meet, in any arrival order, with the same result on both.
- **AC-5 (forward compatibility)**: Unknown note kinds, body types, metadata fields, and blocks survive load and save unchanged. A notebook whose `formatVersion` is higher than the app supports opens read only with a clear message and is never rewritten.
- **AC-6 (damage isolation)**: A damaged, truncated, or unauthenticated file marks only its own note or update as damaged and is reported by id. Every other note opens. The app never deletes or edits a damaged file. A wrong key is told apart from damage: if the key check in `notebook.json` rejects the available key, the app reports a locked or wrong key notebook, not a notebook full of damaged notes.
- **AC-7 (private on disk)**: Apart from `notebook.json`, no file in `.notes/` contains a title, text, folder name, or kind in plain bytes, and every name is a random id. The readable mirror sits outside `.notes/` and is covered by AC-15.
- **AC-8 (safe delete)**: A trashed note is restorable. After the retention period a purge removes its content and leaves a tombstone. A late update from another device for a tombstoned id does not bring the note back.
- **AC-9 (rebuildable index)**: The search index and list view can be rebuilt from `.notes/` plus the key alone, with the app data folder empty.
- **AC-10 (crash safety)**: Killing the app at any point during a write leaves either the old state or the new state, never a half written file in use. Stray temp files are ignored.
- **AC-11 (safe compaction)**: Compaction never loses an update, including one that arrives while it runs, and the state after compaction equals the state before.
- **AC-12 (one note, one editor)**: Every note is one document of blocks with one envelope, whatever its kind (note, sheet, pass, canvas, date, drawing, form). A kind is only a template: starting blocks, default fields, icon and tint. It never changes storage. One note can hold text, checks, tables, sheets, ink, images, stickers, embedded notes and links in any order, as flow blocks or free blocks anchored to another block. A block of an unknown type is kept unchanged and shown as a placeholder. A note whose `bodyType` is unknown opens as a locked placeholder that keeps all its data and can still be copied. It never opens as plain text, and its bytes are never rewritten.
- **AC-13 (links, tags, embeds)**: A link or embed holds the target's id, so renaming never breaks it. Backlinks are never stored: they are derived from the index, which rebuilds from `.notes/` plus the key (AC-9). A link or embed to a trashed or purged note shows a placeholder and never recreates it. Embedding cycles are cut at read time. Tags merge one by one.
- **AC-14 (databases)**: A folder may carry a schema and views. Its rows are the notes inside it, and their values live in each note's `props`. Opening such a folder as a plain folder shows every note unchanged. A note whose `props` do not match the schema stays intact.
- **AC-15 (readable mirror)**: With the Private switch off (the default), each device keeps a readable mirror beside `.notes/`: folders as folders and notes as files, named from titles. It is derived, never synced, and regenerated from `.notes/`. A text edit made to a mirror file outside the app is merged into the note, and blocks a file cannot carry are never altered by it. Deleting a mirror file moves the note to Recently deleted. Names are unique ignoring case. Sensitive and locked items are never written readable. Test: delete the whole mirror and it is rebuilt with the same names and content.
- **AC-16 (locked items)**: A note or folder marked locked is sealed twice, the normal seal and an inner seal keyed from the lock passcode (spec 0003, AC-18). It shows in the mirror as an encrypted `.locked` file, never as readable text, and is excluded from the index and publishing. Loading and merging its updates needs the lock passcode. Until then its files are kept as they are and it shows as locked.
- **AC-17 (no readable files in a synced place)**: The app never writes the readable mirror inside a detected synced location unless the user confirmed an override, and the only thing it ever gives a remote or sync provider is sealed `.notes/` content. Test: choose a folder inside a simulated Dropbox, iCloud and OneDrive root, the mirror stays off and no readable file is created. Add a pointed folder remote and a byte scan of it finds no readable note.

## Decision

**Chosen option**: Option 1: One encrypted CRDT document per note and per folder, stored as a per document directory of a snapshot plus per device update files, with the tree carried as parent and position fields.

**Implementation skills**: none installed. Yjs (UI) and `yrs` (Rust) are new tools for this project. The skills search was offered and skipped (see Follow-up).

**Settled by this spec** (carried from spec 0001, not reopened): the document is a tree stored encrypted with markdown as export only; the index is per device and never inside `.notes/`; writes are atomic; only the Rust core touches files; crypto strength is feature 4.

## Feature design

### On disk layout

```
<Documents>/notables/            the notebook folder: lowercase, any path may be chosen
  .notes/                        the store: sealed, the only part that is synced or copied (like .git/)
    notebook.json                plain: formatVersion, notebookId, activeKeyId, keys[] (key check), slots[] (spec 0003)
    docs/<aa>/<id>/              one directory per note, per folder, and for the settings document; <aa> = first 2 hex chars of <id>
      <hash>.snap                full CRDT state; <hash> = first 32 hex chars of a keyed hash (`HMAC-SHA-256` keyed with the notebook's `name` key from spec 0003) of the plaintext state
      <deviceId>-<rand>.upd      one update; <rand> = 16 random hex chars, no counter, order is not needed
      <yyyy-mm-dd>.hist          history point, never loaded by default
      tombstone.bin              only after a purge: the sealed marker that buries the id
    blobs/<aa>/<id>.bin          attachment bytes by random id (details: feature 11)
    tmp/                         temp files, ignored on read, one rule to exclude from sync
  Fiction/ Money/ Personal/ ...  the readable mirror: your folders and notes as real folders and files (see below)
```

The settings document has the reserved id of 32 zeros (`docs/00/0000...`). It holds the created date, `trashRetentionDays`, defaults, theme and sticker packs, and merges like a note.

Rules:
- `<id>` and `<deviceId>` are 128 bit random values written as 32 lowercase hex characters. Lowercase hex only, so names are safe on case insensitive and Windows filesystems. The longest relative path inside `.notes/` is about 110 characters.
- Only relative paths exist inside `.notes/`. No symlinks. Nothing inside belongs to one device.
- A device id is created on first run and kept in the app config folder, never inside `.notes/`. Because file names carry a random suffix and no counter, two machines that end up sharing a device id (a restored config backup, a cloned disk) still never write the same path. Sync tools should be told to exclude `tmp/`.
- Every sealed file's authentication tag covers its whole body, so a truncated file under its final name fails to open and counts as damaged, never as a shorter valid update.
- The index, the map from each mirror file to its note id, window state, lock state, and attempt counter live in the app data folder (spec 0001). There is no `.ignore` file and no source map.

### The readable mirror

`.notes/` is the truth. The folders and files beside it are a local mirror that each device keeps, like a git working tree beside `.git/`. Only `.notes/` is synced or copied between devices. The mirror is on by default and a per notebook Private switch turns it off (no mirror, nothing else changes).

| Rule | Detail |
|---|---|
| Files | A folder is a folder. A text note is `.md`, a sheet is `.csv` (values only), an ink drawing is `.svg`, images sit beside their note. Rich notes (canvas, mixed) are flattened to text and links. No front matter. |
| Direction | The mirror is regenerated from `.notes/`. A text edit made to a mirror file outside the app is merged into the note as one more edit. Blocks a file cannot carry (ink, formulas, stickers, free layout) stay in `.notes/` and an outside edit never alters them. |
| Names | From the title, unique ignoring case, unsafe characters replaced, duplicates get ` (2)`, chapters in a book are numbered by position. Renaming a file renames the note. |
| Delete | Deleting a mirror file moves the note to Recently deleted. The trash is not shown as a folder. |
| Never readable | Sensitive notes, secret blocks and locked items are never written in readable form. A locked item shows as an encrypted `.locked` file. |
| Identity | The path to note id map is local and rebuildable, never inside `.notes/`. |
| Where it may live | The notebook folder is never what a sync tool or remote watches. Default `~/notables/`, outside every sync root. The app checks for known synced locations (iCloud Drive including Desktop and Documents sync, Dropbox, OneDrive, Google Drive, Nextcloud, Syncthing folders) when a folder is chosen and again at each launch. In one, the mirror stays off (Private on) and the app says why in one line. The user may override after confirming that the provider could read the files. |
| Remotes get sealed files only | A remote, including a pointed folder, receives only the contents of `.notes/`, copied by the app. The notebook folder stays local, like a git working tree, and the remote is the bare copy. |
| Exclusion markers | Best effort, when the mirror is on: the Dropbox ignore attribute (`com.dropbox.ignored`) and a Syncthing `.stignore`. iCloud, OneDrive and Google Drive have no reliable per folder marker that I know of, so detection is the defence there. To be verified in a spike. |
| Phones | The mirror is off by default on iOS and Android. A synced container (iCloud container, Files) holds `.notes/` only. |
| Later | A virtual mirror (File Provider on macOS and iOS, projected files on Windows, FUSE on Linux) would show readable files only while the app runs, so nothing readable rests on disk or can be uploaded. |

### File envelope (every sealed file except the two plain ones)

A fixed plaintext header, authenticated as associated data, then the sealed body:

| Field | Size | Meaning |
|---|---|---|
| magic | 4 bytes | `NTBL` |
| envelopeVersion | u16 | layout of this header |
| fileKind | u8 | 1 snapshot, 2 update, 3 blob, 4 tombstone |
| keyId | u16 | which key sealed the body, so keys can rotate |
| body | rest | nonce, ciphertext, tag, defined by feature 4 |

The Rust core reaches the body only through a `Sealer` trait (`seal(kind, bytes) -> bytes`, `open(bytes) -> Result<bytes>`). Feature 4 supplies the real implementation. Slice 1 uses the `KeyProvider` from spec 0001. A plaintext test `Sealer` is allowed only in tests.

### Data model

| Entity | Key | Fields | Relationships |
|---|---|---|---|
| Notebook (`notebook.json`, plain) | `notebookId` | `formatVersion` int, key check and slots (spec 0003) | 1 to N Notes, Folders |
| Settings (CRDT doc, reserved id of 32 zeros) | fixed | `createdAt`, `trashRetentionDays` (default 30), defaults, theme, sticker packs, `schemaVersion` | 1 per Notebook |
| Folder (CRDT doc) | `id` | `name`, `parentId` (null = root), `position`, `createdAt`, `trashedAt?`, `trashBatchId?`, `dbSchema?`, `dbViews?`, `query?` (smart folder), `schemaVersion` | Folder 1:N Folder; Folder 1:N Note |
| Note (CRDT doc: `meta` map plus body) | `id` | `kind`, `bodyType` (`blocks`), `titleOverride?`, `folderId?`, `position`, `pinned`, `tags` set, `isTemplate`, `sensitive`, `locked`, `createdAt`, `trashedAt?`, `trashBatchId?`, `props` map, `schemaVersion` | Note N:1 Folder; Note 1:N Blob refs; Note N:N Note (links, embeds) |
| Blob | `id` | sealed bytes | referenced by id from a note body |
| Tombstone | `id` | `purgedAt`, `entity` (note or folder) | stands in for a purged Note or Folder |

**Inside a note's CRDT document (Yjs):**
- `meta`: a map holding the fields above. Each field merges on its own, last writer wins per field by Yjs's own ordering, never by wall clock.
- The body, chosen by `meta.bodyType`, written once at creation and never changed. Today the only value is `blocks`. The value exists so a future format can add another body type without breaking older apps (AC-12).
  - `blocks`: an ordered tree of blocks, bound to the editor through `@lexical/yjs` for text and to our own block layer for the rest. The build reads that package's documentation for its exact root type name and records it in `core/model`. Every block has a random id, a namespaced `type` string (`core.text`, `core.check`, `core.table`, `core.sheet`, `core.ink`, `core.image`, `core.sticker`, `core.embed`, `core.secret`, `core.dbview`), and its own fields.
  - **Layout**: a block is `flow` (position in the tree) or `free` (an `anchorBlockId`, offset, size, and layer). Free blocks move with their anchor when text reflows. If the anchor disappears, the block anchors to the nearest surviving ancestor, derived at read time and never written.
  - **Table and sheet blocks**: `rows` and `cols` maps, each entry with a random id and a fractional `position`, and a `cells` map keyed `<rowId>:<colId>` holding the raw input (value or formula string) and the last computed value. Cells are never keyed by a position such as `B7`, so an insert on one device and an edit on another merge onto the right cell. Formulas are evaluated by the UI, and the stored computed value exists so Rust can index it. A very large sheet may later move into its own child document, and the block then holds its id.
  - **Ink block**: strokes stored compactly, with the shape and size limits decided in the canvas and ink feature.
  - **Link and embed**: hold a target note id. **Secret block**: holds a value that stays hidden until revealed.
- Rust never needs the editor to read a note. It reads `meta` and walks the block tree with `yrs` to extract plain text for search: text blocks, check text, table computed values and image captions. Sensitive notes, and secret blocks, contribute nothing to the index.

**Field rules:**
- `position` is a fractional index string (base 62, compared by byte order, never by locale) that sorts between its neighbours. Notes and folders in one parent share one position space. Two items given the same position are tolerated and ties break by `id`. Moving an item changes one field.
- The shown title is `titleOverride` when set, otherwise the first line of the body, computed at read time and never stored. Clearing the override returns to the automatic title. There is no second field to disagree with.
- `trashBatchId` is a random id written to every item trashed in one action. Restore acts on a batch. A live note inside a trashed folder shows under that folder in Trash.
- `kind` is a string and `bodyType` is `blocks` today. `props` holds a note's typed values, whose shape is set by the template that made it and, in a database folder, by the folder's schema. Unknown kinds, body types, block types and keys are never dropped.
- A kind registry in the app (not on disk) maps each known kind to its starting blocks, default fields, icon and tint. Block types, commands and views are registered in the same one place. There are no third party plugins: anything we add is a block type or view built by us, with a namespaced id. Because the registry lives in the app, an older app meeting a newer kind or block falls back to the rules in AC-12.
- `createdAt` is informational only. Ordering and merging never read a wall clock.
- `schemaVersion` is per document. Additive changes need no bump. A breaking change bumps it and `formatVersion`.

### State transitions

Note and folder lifecycle: `active` ⇄ `trashed` (set or clear `trashedAt`) → `purged` (content deleted, tombstone written). `purged` is final. Restoring acts on a `trashBatchId`, so a folder restores exactly the items trashed with it. A folder is purged only when it has no live children. Otherwise it stays trashed.

### Rules the build must implement (settled here)

| Topic | Rule | Why, and the runner up |
|---|---|---|
| Update writing | The core batches editor updates in memory and writes one update file after 2 seconds of quiet, on blur, and on close. | Stops one file per keystroke. Runner up: fixed interval, which writes while idle. |
| Update naming | `<deviceId>-<rand>.upd`, 16 random hex chars, no counter. | A random name cannot collide even if two machines share a device id, and updates commute so order is not needed. Runner up: a counter, which collides after a config restore. |
| Atomic write | Write `tmp/<deviceId>-<random>` inside `.notes/` (same volume, so the rename is atomic), flush the file, rename to the final name, then flush the directory where the OS allows it (on Windows only the file flush is available, which is accepted). | Satisfies AC-10. A device deletes its own temp files older than 24 hours. |
| Load a note | Read every snapshot that opens and every update file that opens (never `*.hist`), and apply them all in one batch. There is no "newest" snapshot. Order of arrival does not matter. | Yjs merge is idempotent and commutative, so the union is always right, even with several snapshots or a bad one. |
| Yjs writer id | The Yjs `clientID` is random per open session, chosen in Rust. | A fixed id per device would collide when two machines share a device id. State vector growth is accepted. |
| Who owns an open note | Rust holds the authoritative `yrs` document for each open note. The editor's document is a mirror. `apply_update` is the only way the editor changes it, and `load_doc` is the only way it is filled, using a state vector diff on reopen. The 2 second batching happens in Rust. | One owner avoids echo loops. |
| Compaction | A device may compact a note only when every file in its directory has been unchanged for 10 minutes and it has at least 32 of its own update files, or its updates exceed the snapshot size. It writes `<hash>.snap` (name from the plaintext state, so two devices compacting the same state write the same name), verifies it opens and covers the state it loaded, then deletes only its own update files that the snapshot covers. It never deletes another device's file or an older snapshot. A snapshot another snapshot fully covers (its state vector is contained) may be deleted by the device that wrote it. | A device can only lose its own data and only after a covering snapshot is on disk, which is why AC-3 and AC-11 hold. Other devices' update files are removed by their owners on their next compaction pass. Runner up: letting anyone delete merged files, which can destroy an update that is not yet synced anywhere else. |
| Incomplete view | A device that sees an update file whose owner device id it has seen before but whose snapshot it cannot find, or a note directory that is empty, treats the note as still syncing. It never recovers, compacts, or purges such a note until the directory has been stable for 10 minutes. | Sync tools deliver files in any order, so a partial view is normal. |
| History | Compaction keeps deleted content (no garbage collection). At most one `<date>.hist` is written per day, separate from loading. Retention and any real erase of old content belong to feature 13. | Keeps version history possible with no format change. Cost is disk and no per block erase until feature 13. |
| Trash and purge | Trash sets `trashedAt` and `trashBatchId`. Purge is the one wall clock action. A device purges an item only when it has been trashed longer than `trashRetentionDays` from the settings document plus one day of margin. It deletes every other file in the item's id directory and writes `tombstone.bin` there, whose body is sealed and holds the item id. A tombstone is permanent. | Prevents resurrection. One notebook level value means devices agree, and the margin absorbs clock skew. Runner up: a per device setting, where the shortest wins. |
| Late writes to tombstoned ids | Once a tombstone opens and its sealed id matches its directory name, any file under that id is ignored. The device that wrote such a file deletes it. A tombstone that fails to open or does not match changes nothing. | Tombstone wins (AC-8) without a device deleting files it does not own. |
| Folder cycles | If a parent chain loops, the folder with the greatest `id` in the loop is shown at the root. This is derived at read time and never written. | Every device with the same files picks the same folder, and no device writes competing fixes. |
| Orphans | A note or folder whose parent is tombstoned, or is missing after the directory has been stable for 10 minutes, is shown under a virtual root group named Recovered, sorted by `createdAt` then `id`. The group is display only, nothing is written or deleted, and it has the fixed id `recovered`. | Satisfies AC-2 without losing anything or mistaking a not yet synced parent for a missing one. |
| Damage | A file that fails the header check, authentication, or parsing is skipped and logged by id and file kind only, never by path text or content. A bad snapshot with good updates loads from the updates. The note shows a damaged badge. Nothing is moved, repaired, or deleted. If no file in the notebook opens, report a wrong key, not mass damage. | Moving files would itself be a sync event. Satisfies AC-6. |
| Index key | The per device index is keyed by `notebookId` plus the canonical folder path. | Two copies of one notebook on one machine must not share an index. |
| Format version gate | `formatVersion` above what the app knows: open read only with a clear message, write nothing. A document whose `schemaVersion` is above what the app knows opens read only for that note alone, with its bytes untouched. | Satisfies AC-5, and covers an old app meeting a note a newer app upgraded. |
| Unknown data | Unknown `meta` and `props` keys, body types, block types, and unknown body nodes are kept as they are. Yjs preserves unknown shared types without the app knowing them. | Satisfies AC-5. |
| Default location | Desktop: `<Documents>/notables/`, where `<Documents>` is the OS's own Documents folder (decided 2026-12-05), with `.notes/` inside. iOS: the app's own Documents folder. Android: the app's private storage, since public Documents needs a user granted folder. The path is per device app config, never in the notebook, and a path that has gone missing locks the app with `NotebookMissing`, never a new notebook. Any path may be chosen. | Lowercase so it behaves the same on every filesystem. Documents is where people look for their files, and the OS resolves its localized name and any cloud redirect. The sealed `.notes/` is safe in a synced Documents; the readable mirror is not, so the mirror stays off by default until it is built (open). |

### Rust core interface (module `core/notebook`, no `tauri` import)

| Function | Inputs | Outputs | Key errors |
|---|---|---|---|
| `create_notebook` | path, `Sealer` | `Notebook` | `NotEmpty`, `Io` |
| `open_notebook` | path, `Sealer` | `Notebook` or read only `Notebook` | `NotANotebook`, `Locked`, `FormatTooNew` (opens read only) |
| `create_note` | kind, folderId?, title? | `NoteId` | `ReadOnly` |
| `create_folder` | name, parentId? | `FolderId` | `ReadOnly` |
| `load_doc` | id | document state bytes for the editor plus a damage report | `NotFound`, `Damaged` |
| `apply_update` | id, update bytes from the editor | none | `NotFound`, `ReadOnly`, `Tombstoned` |
| `set_meta` | id, field, value | none | `ReadOnly`, `BadValue` |
| `move_item` | id, newParentId?, afterId? | none | `Cycle` resolved, `ReadOnly` |
| `trash`, `restore`, `purge_due` | id or none | none | `NotFound` |
| `scan` | previous listing | changed ids, damage list | `Io` |
| `rebuild_index_source` | none | iterator of (id, meta, plain text) for the index | `Io` |

`scan` compares directory listings and file sizes, not contents, so it is cheap. It feeds the watcher in spec 0001 with changed ids only.

**Value sourcing**:
| Action | Value produced or displayed | Source |
|---|---|---|
| Open | Which notebook this is | `notebookId` in `notebook.json` |
| Open | Whether the app may write | `formatVersion` in `notebook.json` against the app's supported version |
| Any write | This device's id | app config folder, created at first run |
| Update file | File name suffix | 16 random hex chars from the OS random source |
| Snapshot file | File name hash | `HMAC-SHA-256` of the plaintext state, keyed with the `name` key derived from the notebook key, cut to 32 hex characters (spec 0003) |
| Yjs write | Writer id | random per open session |
| List and tree | Parent and order of an item | `parentId` and `position` in its own `meta` |
| Title shown | Title text | `meta.titleOverride`, else the first line of the body, computed at read time |
| Created date shown | Date | `meta.createdAt`, set once by the creating device. The notebook's own created date is in the settings document. |
| Trash view | Days left before purge | `trashedAt` plus `trashRetentionDays` in the settings document |
| Restore | Which items return together | `trashBatchId` |
| Recovered group | Members and order | items whose parent is tombstoned or settled missing, sorted by `createdAt` then `id` |
| Index | Which index file | `notebookId` plus canonical folder path |
| Seal and open | Which key | `keyId` in the file header, resolved through `notebook.json` (feature 4) |
| Plain text for search | Searchable text | `yrs` walk of the body type, inside Rust |
| Unlock screen | That a key is needed | whether the key check in `notebook.json` matches the key the keychain returns (feature 4) |

**Key invariants**:
- Ids are unique, random, and never reused. A tombstoned id is never recreated.
- A device writes only its own update files, keyed hash named snapshots, and its own temp files. Sync also adds verified downloads of other devices' files under their original names.
- A device deletes only files it created, and only after a snapshot on disk covers them. The other deletions are files under an authenticated tombstoned id (by the device that wrote them, and through sync by any device that holds a copy), and through sync a local copy of another device's update file that its owner deleted, once a snapshot that covers it is present locally.
- A note with an empty or partly delivered directory is never recovered, compacted, or purged until the directory is stable.
- The tree is a function of `parentId` and `position` fields alone. No file lists children.
- No file in `.notes/` other than `notebook.json` carries readable user data.

**Security model**: A copied `.notes/` reveals only the format version, notebook id, the key check (and the recovery slot if the user made one), how many notes exist, and their rough sizes and activity times. It does not reveal titles, text, folder names, kinds, or structure. Filenames are random. Strength of encryption, key storage, the passcode attempt limit, and recovery are feature 4. This spec does not enforce attempt counts: the limit can only live in the app, so an attacker with a copy attacks offline, and protection is the key derivation cost and passcode strength. The readable mirror sits outside this model: it is protected only by the operating system's disk encryption, and sensitive and locked items never appear in it readable. No regulated data scope is named.

**Configuration required**: none from the environment. App config holds `deviceId` and the notebook path. The retention period lives in the settings document as `trashRetentionDays` (default 30), so every device agrees.

**Critical test scenarios**:
- Happy path: create a note and folder, edit, close, zip `.notes/`, unzip elsewhere, open with the key, tree and content equal, verifies **AC-1, AC-2, AC-9**
- Merge: two simulated devices edit different blocks and different fields offline, copy files across both ways in both orders, both end equal, verifies **AC-3, AC-4**
- Failure: truncate one update file, flip a byte in a snapshot, kill a write halfway, only that note shows damaged and every other note opens, verifies **AC-6, AC-10**
- Compatibility: a note with an unknown kind, an unknown `meta` key, and an unknown body node, load and save, bytes of the unknown parts survive, and a notebook with `formatVersion + 1` opens read only, verifies **AC-5, AC-12**
- Delete: trash, restore, purge past retention, then inject an old update file for that id, the note stays gone, verifies **AC-8**
- Compaction: run it while a second device's update arrives, no update is lost and state is equal. Also: two devices share one device id and both write, no file is overwritten. Also: a device holds a snapshot but not the updates it covers, or the reverse, and shows the note as still syncing without recovering or purging it, verifies **AC-3, AC-11**
- Wrong key: open with a wrong key, the app reports a wrong key and not a notebook full of damaged notes, verifies **AC-6**
- Trash batch: trash a folder with notes and, separately, one note in it, restore the folder, only the items trashed with it return, verifies **AC-8**
- Privacy: search all bytes of all sealed files for a known title, text, and folder name, none found, verifies **AC-7**
- Move: two devices move two folders into each other, both resolve to the same tree, none lost, verifies **AC-2, AC-4**
- Mirror: delete the whole mirror and it is rebuilt with the same names and content, an outside text edit is merged, an outside edit to ink or formulas changes nothing, and a locked note appears only as `.locked`, verifies **AC-15, AC-16**

## Build plan

Order follows the project's Tracer Bullet approach: one thin note makes the whole round trip first, then each strand thickens. Prototype workflow tier, so self checks come with each task and nothing runs after `/develop`.

1. Add the types and path helpers in `core/model` and `core/notebook`: ids, shard paths, device id, file names, the file envelope header read and write, and the `Sealer` trait with the slice 1 implementation behind it, satisfies **AC-1, AC-3, AC-7**
2. Create and open a notebook: `notebook.json` with a placeholder key check, the version gate and read only mode, satisfies **AC-1, AC-5**
3. Thin thread: create one note, hold it in a `yrs` document, write an update file atomically, reload from disk and return the bytes to the editor, satisfies **AC-9, AC-10, AC-12**
4. Load every snapshot and update as one union, batched writes in Rust, random update names, the open note ownership rule, satisfies **AC-3, AC-4**
5. Folders as documents, `parentId` and `position`, tree building, fractional index, cycle and orphan rules, satisfies **AC-2**
6. Block envelope: `kind`, `bodyType`, the block tree with flow and free layout, `props`, `tags`, `titleOverride` with the computed title, unknown kind, block and key preservation, satisfies **AC-5, AC-12**
6b. Links, embeds, backlinks from the index, folder `dbSchema`, `dbViews` and `query`, satisfies **AC-13, AC-14**
7. Trash batches, restore, purge due with the grace margin, authenticated tombstones, late write handling, satisfies **AC-8**
8. Compaction with the stable directory window, verification, own files only deletion, and the daily checkpoint, satisfies **AC-3, AC-11**
9. Damage handling and the report, plus stray temp file cleanup, satisfies **AC-6, AC-10**
10. `scan` and `rebuild_index_source` for the index and watcher in spec 0001, satisfies **AC-9**
11. Test fixtures and the scenarios above, including a committed golden `.notes/` folder that later versions must still open, satisfies **AC-1 to AC-14**
12. Settings document, then the readable mirror (generate, watch, merge a text edit, names), then locked items with spec 0003 task 13, satisfies **AC-15, AC-16**

Pin `yrs` and the Yjs packages to exact versions in task 3, after checking the current release (see Follow-up).

## Consequences

**Positive**:
- Sync tools see only whole files that one device owns, so they cannot create conflicted copies of notes.
- Block level merge of text, canvas items, and metadata with one mechanism and one set of files.
- The folder is self contained: copy, zip, move, back up, or point at a synced path with no export step.
- Version history and the unknown data rule need no later format change.
- A damaged file costs one note or one edit, not the notebook.

**Negative / tradeoffs**:
- A note is a directory of several files. A notebook of many thousands of notes means many thousands of directories, and first open on a new device must read and decrypt everything to build its index.
- CRDT history grows. Compaction keeps deleted content for history, so files only shrink by checkpoint pruning (feature 13).
- Plain markdown tools and Obsidian style editing cannot read `.notes/`. Markdown export is the bridge.
- We commit to Yjs, and Yjs's wire format and `yrs`'s version tracking become a long term dependency. The two packages must stay pinned and tested together.
- File counts, sizes, and write times are visible without the key. No file format can hide them.
- Reading Lexical's body in Rust means walking its shared type, which ties the Rust text extractor to the binding's document shape.
- Tombstones are permanent, so a very old notebook keeps one tiny file per ever purged item.

**Neutral**:
- Scope feature 3's wording ("markdown files") is out of date and needs reconciling (see Follow-up).
- Feature 4 owns the key check and slots inside `notebook.json` and the sealed body. This spec only reserves where they go.

## Follow-up

- [x] Scope features 3, 9, 10, 11 and 12 were reworded on 2026-12-04 to match `docs/domain.md` (no markdown, one block document, tags, links, databases, copies and remotes). Link this spec to feature 3 when it is next touched.
- [ ] Feature 4 (spec 0003, revised) keeps the key check and slots in `notebook.json` and must define the `Sealer` body (nonce, tag, AAD including the header), the passcode key derivation cost, the recovery phrase and passkey slots, and what happens after 3 failed tries. Note for feature 4: the app can only count tries on one device, and an offline copy has no limit.
- [ ] Before task 3, confirm the current `yrs` release and the `@lexical/yjs` and `yjs` pairing. The landscape check found `yrs` at 0.28.2 on lib.rs, but other sources showed 0.27.3 and 0.28.0, and crates.io was not reachable. A separate Lexical package for Yjs 14 was mentioned and not verified.
- [ ] Confirm Yjs behavior this spec relies on: unknown shared types survive a round trip through `yrs`, and compaction without garbage collection produces files of an acceptable size on a real sample.
- [ ] Spike in task 3: the exact root shared type name `@lexical/yjs` uses, and how Rust walks it to extract plain text.
- [ ] The canvas feature (18) must decide the `canvas` map's item shapes, stroke storage, and the viewport. Strokes inside a CRDT can grow fast, so measure early.
- [ ] Feature 13 owns checkpoint retention and the restore screens.
- [ ] Feature 11 owns blob contents, size limits, and the reference shape in the body. Blobs use random ids, not content hashes, so identical files do not reveal each other.
- [ ] Feature 9 must test the real sync behavior of iCloud and similar folders: files appearing out of order, partial files, and renames. The `tmp/` folder and rename rule need a check there.
- [ ] Feature 16 must measure first open of a large notebook on a new device and decide whether the index may be built in the background while notes open on demand.
- [ ] Windows: confirm the longest relative path stays under the path limit when the notebook root is itself deep. Windows has no directory flush, so atomic writes rely on the file flush and rename only. Check this on real hardware.
- [ ] Other devices' update files are only removed by their owners, so a device that never opens a note again leaves its update files behind. Measure this, and add a documented cleanup later if it matters.
- [ ] Sync tools may show a rename as a delete plus a create, or redeliver an old update file after its owner removed it. Both are merged harmlessly, and the owner's next pass removes it again. Test this in feature 9.
- [ ] Feature 13 must offer a real erase of old content, since compaction keeps deleted text for history and purge only covers whole items.
- [ ] Agent Skills for Yjs and `yrs`: you declined the search for this spec. Run it later for the project if you want it.
- [ ] Mirror: decide how an outside edit that arrives while the same note was edited on another device is merged (it enters the CRDT as one more edit), and test with editors that save by rename.
- [ ] Mirror: build the synced location detection (iCloud Drive including Desktop and Documents sync, Dropbox, OneDrive, Google Drive, Nextcloud, Syncthing) and test it on real installs. Confirm that the Dropbox ignore attribute and a Syncthing `.stignore` work, and check whether a dot folder `.notes/` syncs at all. Also note that backups (Time Machine, File History) and OS indexers read the mirror too, since it is plain files.
- [ ] Mirror names: Windows reserved names, trailing dots and spaces, the 260 character path limit, and Unicode normalisation (macOS stores NFD).
- [ ] Images: compress on import (resize the long edge, WebP or AVIF), keep an original only on the device that added it (feature 11).
- [ ] Rationale: `rationale.md` does not yet cover the flattened `docs/` folder, why packs were rejected (cost of rewriting large files), or the readable mirror. Add it before acceptance.

## Rationale

Reasoning and options: see [rationale.md](rationale.md).

## Build status (2026-12-05)

The readable mirror is built both ways (AC-15): `core/mirror.rs` writes it and `core/markdown.rs` reads outside edits back on window focus and at open. An outside text edit is applied only when the note is unchanged in the app since the file was written and holds plain blocks (a note with an image, recording, drawing or link card is never altered by a file edit); otherwise the app keeps its version and the file's text is saved beside it as `<name> (your edit).md`. Not built yet: the Private switch, deleting a file moves the note to Recently deleted (today the app recreates it), locked items, and AC-17 synced-folder detection.
