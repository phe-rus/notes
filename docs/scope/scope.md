# Scope: Notables

Notables is a private, encrypted notebook for one person. It is a thin shell over a `.notes/` folder of sealed documents, in the spirit of `.git`: anything inside `.notes/` is indexed, and copying or syncing means copying that folder. Everything starts local: one copy on the device, no account, no cloud. A copy is a "photocopy" (zip export or pointed folder), and sync through a remote is optional. It runs on Linux, macOS, and Windows first, with phones after. Publishing works to a public platform comes later and is kept out of this first pass. See [domain.md](../domain.md) for the model.

**Build approach:** Tracer Bullet (prove the whole pipe works first: one real note travels from the UI through the Rust core, is encrypted, lands in `.notes/`, is indexed, and comes back, then every later slice thickens one strand).
**Workflow:** Prototype (nothing after `/develop`, you rely on its own build time self check). The project default level of rigor. `/architect` is the recommended first stop for a feature with a real decision, but skippable when you already know the build. Any feature can carry its own tag (e.g. `· GA`) to do more or less.

_These are recommendations to keep your build orderly, not requirements. Skip anything that does not fit: if you already know how to build a feature, use `/develop` and skip `/architect`. You decide when a feature is `done`._

**What exists today:** a Tauri, Vite, React, and TanStack Router scaffold with PassUI installed, plus a sidebar and two placeholder routes. You decided to discard the sidebar and placeholders and keep only the Tauri shell. They are not enrolled as built features. Replace them when the first slice lands.

## At a glance

| # | Feature | Phase | Status |
|---|---------|-------|--------|
| 1 | Stack & architecture | Foundation | in-progress |
| 2 | Coding standards & tooling | Foundation | planned |
| 3 | The `.notes/` format & data model | Foundation | in-progress |
| 4 | Encryption & key custody | Foundation | in-progress |
| 5 | Design system & UI foundation | Foundation | planned |
| 6 | Write, store, find, and open one note | Slice 1 | planned |
| 7 | Folders & everyday organization | Slice 2 | planned |
| 8 | Full text search | Slice 2 | planned |
| 9 | Copies and remotes: the pointed folder first | Slice 3 | in-progress |
| 10 | Recovery phrase & new device restore | Slice 3 | planned |
| 11 | Attachments & images | Slice 4 | planned |
| 12 | Blocks, templates & kinds | Slice 4 | planned |
| 13 | Version history | Slice 4 | planned |
| 14 | Accessibility (WCAG AA) | Slice 5 | planned |
| 15 | Internationalization | Slice 5 | planned |
| 16 | Performance budget | Slice 5 | planned |
| 17 | Opt in crash & error reporting | Slice 5 | planned |
| 18 | Ink & free layout (from spec 0001) | Slice 4 | planned |
| 19 | Tags, links & backlinks | Slice 4 | planned |
| 20 | Databases & smart folders | Slice 4 | planned |
| 21 | Capture | Slice 4 | planned |

## Foundations

### 1. Stack & architecture · in-progress
Decide the split between the Rust core (structures, storage, access, indexing, crypto) and the React UI, and how the two talk. Reshape the existing Tauri scaffold to match, and remove the disliked prototype.
**Done when:** a spec records the Rust and UI boundary, and the app boots on all three desktop systems with the prototype sidebar and placeholder routes gone.
- [x] Decide the stack (spec): `/architect stack & architecture`
- [ ] Scaffold from the decision: `/develop stack & architecture`
Spec [0001](../specs/0001-notebook-desktop-stack/index.md)

### 2. Coding standards & tooling
Capture conventions for both the Rust core and the UI, then install lint, format, and pre commit checks from the real project.
**Done when:** root `AGENTS.md` reflects the real stack, and lint, format, and pre commit run clean for Rust and TypeScript.
- [ ] Capture conventions and tooling choices: `/audit`
- [ ] Install the tooling: `/develop tooling`

### 3. The `.notes/` format & data model · in-progress
How a notebook looks on disk: folder layout, note files, metadata, the index, and how the `.git` style idea of a hidden, self describing folder is kept. Includes one note model: a document of blocks with tags, links, and folder schemas, where kinds are only templates. See [domain.md](../domain.md).
**Done when:** a spec defines the on disk layout and the note model, and the layout can be moved to another device or synced path without breaking.
- [x] Design it (spec): `/architect the .notes format & data model`
- [ ] Build it: `/develop the .notes format & data model`
  - [ ] Types, file envelope, and create or open a notebook (AC-1, AC-5, AC-7)
  - [ ] One note round trip with union loading, batched writes, and merge (AC-3, AC-4, AC-9, AC-10, AC-12)
  - [ ] Folders and tree order, typed envelope, trash and tombstones (AC-2, AC-5, AC-8, AC-12)
  - [ ] Compaction, damage handling, scan for the index, and golden fixtures (AC-3, AC-6, AC-9, AC-10, AC-11)
Spec [0002](../specs/0002-notes-folder-format/index.md)

### 4. Encryption & key custody · in-progress · GA
Every note and index entry is end to end encrypted, so `.notes/` is useless to anyone who copies it. Decide the key hierarchy and where keys live on each OS, with no account needed.
**Done when:** a copied `.notes/` folder cannot be read without the key, keys live in the device keychain, and the app works fully offline with no sign in.
- [x] Design it (spec): `/architect encryption & key custody`
- [ ] Build it: `/develop encryption & key custody`
  - [ ] Core crypto, sealer, and WebCrypto vectors (AC-2, AC-3, AC-4, AC-8, AC-9)
  - [ ] Keychain custody, notebook creation, and locked states (AC-1, AC-5, AC-6, AC-11)
  - [ ] Recovery phrase, index key, and chunked blobs (AC-7, AC-10, AC-14, AC-16)
  - [ ] Linux passcode fallback and Apple key sync (AC-12, AC-13)
  - [ ] Hardening and golden fixtures (AC-2, AC-3, AC-14, AC-15, AC-17)
- [ ] Verify it: `/check verify encryption & key custody`
- [ ] Test it: `/test encryption & key custody`
- [ ] Review it (fresh model): `/check review encryption & key custody`
- [ ] Document it: `/document encryption & key custody`
Spec [0003](../specs/0003-encryption-key-custody/index.md)

### 5. Design system & UI foundation · needs a decision
The visual language and base components, built on PassUI and aware of the host OS, slim and smooth, Apple standard in feel. This is the design step you asked to come after scoping, so run `/impeccable shape` here.
**Done when:** `DESIGN.md` and the base components cover type, color, spacing, and focus and keyboard behavior, and adapt to the host OS.
- [ ] Design it (spec): `/architect design system & UI foundation`

## Slice 1: The first note, end to end

### 6. Write, store, find, and open one note · needs a decision
The tracer bullet. First launch needs no account. You write a note, the Rust core encrypts it into `.notes/`, indexes it, and the UI lists and reopens it. Real storage, real encryption, real UI, just narrow.
**Done when:** a user installs, opens the app with no sign in, writes a note, quits, relaunches, and sees the note again, while the file on disk is unreadable without the key.
- [ ] Design it (spec): `/architect write, store, find, and open one note`

## Slice 2: A notebook you can live in

### 7. Folders & everyday organization
Apple Notes style folders, pinned notes, and a recents list, so the notebook scales past a handful of notes.
**Done when:** a user can create, rename, and move folders and notes, pin a note, and see recents, and the layout matches the folders inside `.notes/`.
- [ ] Build it: `/develop folders & everyday organization`

### 8. Full text search · needs a decision
Search across every note from the local index, which lives in the Rust core and respects encryption.
**Done when:** typing returns matches from titles and bodies in an instant, results open the note, and the index rebuilds itself if `.notes/` changes outside the app.
- [ ] Design it (spec): `/architect full text search`

## Slice 3: Your notebook on every device

### 9. Copies and remotes: the pointed folder first · in-progress
Keeping a copy is always the user's choice. First: a one tap photocopy (zip export), opening a notebook from a zip or folder, and pointing the notebook at another folder, which doubles as the first remote (iCloud Drive, Dropbox, Syncthing, a USB stick). Notables notices changes made by another device and indexes them safely. Later remotes (Notables Cloud, a bring your own bucket) are separate features under the Deferred list, all behind one small interface: list, read, write, delete your own file.
**Done when:** a user can export and reopen a copy, and with `.notes/` on a synced folder a note written on one device appears on another, and two edits to one note never silently lose data.
Spec [0004](../specs/0004-remotes-and-sync/index.md)
- [x] Design it (spec): `/architect copies and remotes: the pointed folder first`
- [ ] Build it: `/develop copies and remotes: the pointed folder first`
  - [ ] Remote trait, sync engine and the pointed folder tracer thread, safe deletes (AC-2 to AC-8)
  - [ ] Status, photocopy export and open from zip (AC-15, AC-16, AC-18, AC-19)
  - [ ] Nearby sync after the spike, then new device approval (AC-13, AC-14)
  - [ ] Notables Cloud Worker and the cloud remote (AC-1, AC-9 to AC-11, AC-17)

### 10. Recovery phrase & new device restore · needs a decision · GA
An optional recovery phrase as the fallback to the device keychain, offered once and calmly, so a new device or wiped keychain can reopen an existing `.notes/`. Without it, losing the device and the passcode means the notes are gone, and the app says so plainly.
**Done when:** a user can save a recovery phrase, set up a second device with the synced folder and the phrase, and read their notes there.
- [ ] Design it (spec): `/architect recovery phrase & new device restore`

## Slice 4: More than plain text

### 11. Attachments & images · needs a decision
Files and pictures kept inside `.notes/` as sealed blobs referenced from a note, encrypted the same way. Markdown is export only.
**Done when:** a user can add an image or file to a note, see it inline, and it survives sync and restore.
- [ ] Design it (spec): `/architect attachments & images`

### 12. Blocks, templates & kinds · needs a decision
One note, one editor, one document of blocks: text, checks, tables, sheets with formulas, images and galleries, stickers, secret fields, and embedded notes. Kinds (note, sheet, pass, canvas, date, drawing, form) are starting templates, not separate editors, and users can save their own templates. A book is a published folder and a budget is a sheet template, so neither is a kind. Notes and secret blocks can be sensitive: kept out of the search index and unpublishable. "Plugins" are block types and views we ship in the same registry, never third party code.
**Done when:** a user can write one note that mixes a checklist, a table, a sheet with formulas, several images and a secret field, start notes from built-in and own templates, and find it all by search except sensitive content.
- [ ] Design it (spec): `/architect blocks, templates & kinds`

### 19. Tags, links & backlinks · needs a decision
Tags on notes, inline links and mentions by id, backlinks derived from the index, note embeds ("note stickers"), and a graph view drawn from links, tags and folders.
**Done when:** a user can tag a note, link and embed another note, see backlinks, rename a note without breaking a link, and open a graph view.
- [ ] Design it (spec): `/architect tags, links & backlinks`

### 20. Databases & smart folders · needs a decision
A folder can carry a schema and views (table, board, calendar, gallery, list). Its rows are the notes inside it, and a smart folder is a saved query. A database is still an ordinary folder when opened as one.
**Done when:** a user can turn a folder into a database, add typed properties, switch views, and see the same notes as a plain folder.
- [ ] Design it (spec): `/architect databases & smart folders`

### 21. Capture · needs a decision
Quick capture, a web clipper, document scan with searchable text, voice notes, and the share sheet, all landing in an Inbox folder with a source field.
**Done when:** a user can clip a page, scan a document and record a voice note, and each appears as a note in the Inbox.
- [ ] Design it (spec): `/architect capture`

### 13. Version history · needs a decision
Git inspired history of each note, so edits can be rewound.
**Done when:** a user can see earlier versions of a note, compare, and restore one, and history stays encrypted and survives sync.
- [ ] Design it (spec): `/architect version history`

### 18. Ink & free layout · needs a decision · from spec 0001
Pen writing and free placement inside the same note, not a separate canvas. Inline ink blocks first, then free ink, images and stickers anchored to a block so they move with the text, with pan and zoom for canvas style notes. Handwriting that reflows with text only if it proves worth it.
**Done when:** a user can write with a pen between lines of a note, place an image or sticker anywhere, have both stay put when text above changes, and undo across text and ink, with a constant width fallback where the pen gives no pressure.
- [ ] Design it (spec): `/architect ink & free layout`

## Slice 5: Quality you can feel

### 14. Accessibility (WCAG AA)
Keyboard, screen reader, contrast, and focus across every screen built so far.
**Done when:** every screen is fully usable by keyboard and screen reader and meets WCAG AA contrast.
- [ ] Build it: `/develop accessibility`

### 15. Internationalization
Translatable UI text, locale aware dates and numbers, and right to left layout in the shell.
**Done when:** the UI runs in a second language and in a right to left layout without broken screens.
- [ ] Build it: `/develop internationalization`

### 16. Performance budget · needs a decision
Targets for launch time and search speed on a notebook of many thousands of notes, measured on all three systems.
**Done when:** a spec states the targets, and a large test notebook meets them.
- [ ] Design it (spec): `/architect performance budget`

### 17. Opt in crash & error reporting · needs a decision
Local first and private by default, so reporting is off until the user turns it on, and never includes note content.
**Done when:** a user can opt in, a crash produces a report with no note content, and opting out stops all reporting.
- [ ] Design it (spec): `/architect opt in crash & error reporting`

## Deferred
Out of scope for this pass, kept so the plan stays honest. Each needs a decision before it is built.
- **Publishing platform**: PassID accounts, the Notables web on Cloudflare Workers with its own database, and publishing a work (novel, book, volumes, chapters) with a known publisher and a copyright claimant · needs a decision
- **Reading and community**: anyone can read, view, comment, and like; only the author edits unless access is granted · needs a decision
- **Locking and paid works**: the author can lock or charge for a work; payment method is still undecided · needs a decision · GA
- **Remotes**: Notables Cloud (PassID login, R2 behind a Worker) and a bring your own S3 compatible bucket, behind the one remote interface. Opt in only, never default · needs a decision
- **Plugin points**: PassID and other third party connectors, which the user sets up themselves · needs a decision
- **Mobile**: iOS and Android builds of the same UI, with per platform default notebook locations, the iCloud toggle on iOS, and no auto sync by default on Android · needs a decision
- **Optional app lock** (from spec 0003): Touch ID, Windows Hello, or a passcode that gates the keychain key, off by default · needs a decision
- **Per note extra lock** (from spec 0003): an Apple Notes style "lock this note" with its own key, only if wanted · needs a decision
- **Predictive awareness**: suggestions and anticipation in the UI, once there is enough real use to learn from · needs a decision

## Legend

**The decision box.** Every feature carries exactly one, the sub task whose label ends with `(spec)`. Its wording varies (`Design it (spec)` normally, `Decide the stack (spec)` on Stack & architecture), so skills locate it by that `(spec)` suffix, never by an exact label. Every other box is an execution box and `/architect` never ticks one.

**Feature lifecycle**: the scope updates as a feature moves; each row is what it shows and who sets it:

| State | Set by | The feature shows |
|---|---|---|
| `planned` · needs a decision | `/scope` | one box: `Design it (spec): /architect <feature>` |
| `in-progress` (designed) | `/architect` at spec capture | `Design it` ticked; spec linked; `Build it: /develop <feature>` with 2 to 5 milestones; any surfaced follow up enrolled |
| `in-progress` (building) | `/develop` | milestone boxes tick one by one; code pointer filled |
| `done` | you, when you decide it is (any skill sets it when you say so); `/sync` reconciles | boxes you ran ticked, skipped ones marked skipped; at the Prototype default, the suggested point is right after `/develop` |

- **Next step** is the first unticked box (always a command or a tracked milestone).
- **needs a decision** means run `/architect` first; otherwise straight to `/develop` (or `/audit` for standards and tooling). The tag drops once the spec is captured.
- **Atomic build tasks live in the spec's `## Build plan`, not here.** The scope carries only the milestone rollup.
- **Status** goes `planned`, then `in-progress`, then `done`, plus `existing` (before the workflow) and `dropped` (de scoped, kept for history).
- **Approach tag** beside a heading overrides the project default for that feature. No tag means it inherits.
- **Workflow tier tag** beside a heading (e.g. `· GA`) sets that one feature's rigor above or below the project default. No tag means it inherits the default.
- **Pointer line** (`spec <n> · code in <path>`) is added by `/architect` and `/develop` once those exist.
