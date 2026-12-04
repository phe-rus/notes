# Notables domain model

Status: living draft, 2026-12-04. Changes freely. Specs 0001 to 0003 are the detailed references for the vault. This file says what the parts are and where the lines between them sit.

## Philosophy

Notables is a notebook, not a service. Think of a paper notebook: you own it, it works with no one's permission, and if you lose the only copy it is gone. Everything else is optional and sits on top.

It is inspired by git: the work is a self-contained folder, every copy is complete, and the app is just the tool that opens it (as VS Code opens a project). Unlike git there are no commits, branches or merge screens. History and merging happen automatically.

Principles:
1. **Local first.** The default state is one copy on one device, and that state is complete and unashamed.
2. **Nothing is required.** No account, no cloud, no network. Cloud is never on by default (iOS may enable iCloud at install, that is Apple's layer).
3. **Private by default, public by deliberate act.**
4. **Copying is cheap and honest.** The app never hides that one copy can be lost, and never nags about it.
5. **The core never depends on an account.** An account exists only for things that are inherently hosted.

## Glossary

| Term | Meaning |
|---|---|
| **Notebook** | One folder holding your notes. The unit you copy, move, open and (optionally) sync. Like a repo. |
| **Notebook folder** | The visible root, e.g. `notables/` (lowercase). Holds your readable folders and files (the mirror) and `.notes/`. Any other files the user puts there are left alone. |
| **`.notes/`** | The sealed store inside the notebook folder (spec 0002). Like `.git/`: the truth, and the only part that syncs. |
| **Mirror** | The readable folders and files beside `.notes/`, kept per device and never synced. Off with the Private switch. |
| **Locked item** | A note or folder sealed a second time with its own passcode. Shows as a `.locked` file. |
| **Recovery words** | 5 random words the app generates on request, to recover the notebook if every device is lost. |
| **Identity** | A local name and key pair made on the device with no password, which a PassID account can later attach to. |
| **Folder** | An organising container inside a notebook. A folder may become a book. |
| **Note** | One document of blocks, edited in one editor. A note can mix text, checks, tables, ink, images, stickers, embedded notes and links. |
| **Kind** | A starting template for a note (Note, Sheet, Pass, Canvas, Date, Drawing, Form): which blocks it begins with, default fields, icon and tint. It never changes storage. |
| **Block** | One element of a note, either flow or free (anchored to another block). |
| **Database** | A folder with a schema and views. Its rows are the notes inside it. |
| **Photocopy** | A complete copy of the notebook: a zip export or a pointed folder. Sealed, so it can be put anywhere. |
| **Remote** | An optional place that holds copies of the sealed files so devices can stay in step. Holds ciphertext only. |
| **Notables Cloud** | One kind of remote, run by us. Needs a PassID account. |
| **Book** | A folder that has been published. Its notes are chapters. |
| **Publication** | The platform's hosted, plaintext snapshot of a book's chosen chapters. |
| **Reader** | The public side of the app and website: read, listen, like, rate, comment, report. |
| **PassID** | The account. Used only for Notables Cloud, publishing, voting and the reader library. |

## The folder you see, and the store behind it

```
~/notables/                      lowercase, any location
├── .notes/                      the store: sealed, the only part that syncs or is copied (like .git/)
├── Fiction/                     your folders and notes as real folders and files
│   ├── The Salt Road/           a book is a folder
│   │   ├── 01 Leaving the coast.md
│   │   └── …
│   └── Chapter plan.md
└── Money/
    └── Household budget 2026.csv
```

- **`.notes/` is the truth, the folders and files are a readable mirror** each device keeps for itself, like a git working tree beside `.git/`. Text edits made outside the app flow back in. Ink, formulas, stickers and free layout live only in `.notes/`.
- **Readable by default.** A per notebook Private switch turns the mirror off. Sensitive notes, secret blocks and locked items are never written readable.
- **Locked items.** A note or folder can be locked with its own passcode (at least 8 characters or 3 words, with Face ID or Touch ID for daily use, auto lock after 1 minute on a phone and 5 on a desktop). It is sealed twice and shows in the folder as an encrypted `.locked` file. A forgotten lock passcode cannot be recovered, and the app says so when you lock something.
- **Identity.** Every owner gets a local identity automatically: a name and a key pair made on the device, no password, no screen. Linking a PassID account later attaches it to the account. Nothing moves and nothing restarts.
- **Recovery.** Most people never need it: Apple devices share the key through iCloud Keychain, and a new device can be approved from a nearby one with a short code. If every device is lost, 5 random words the app generates on request recover the notebook. They are never chosen by the user, because chosen words are guessable. A 24 word phrase stays as an advanced option.
- **Sync is one switch.** No device lists, no pairing screens, no choosing a route. The cloud is a plain mirror of `.notes/`. Files are small and never rewritten, so only new bytes travel and the cloud stays cheap. Images are compressed on import and downloaded when opened.

## The note: one editor, one document of blocks

Every note is the same thing: a document of **blocks**, edited in **one editor** whose toolbar adapts to the block you are in. There are no separate editors per kind. A note can mix checks, tables, a sheet, pen writing, several images, stickers, other notes and links, in any order and in any place.

| Block | Notes |
|---|---|
| Text | Paragraph, heading, list, quote, code |
| Check | A task, with an optional date and local reminder |
| Table | Simple table, plus a **sheet** variant with formulas and charts |
| Ink | Pen strokes |
| Image, gallery, file | Several images in different places in one note |
| Sticker | An image or SVG from a pack, placed anywhere |
| Note embed | "Note stickers": another note shown live inside this one |
| Link | An inline reference to a note by id (never by title), a mention, or a date |
| Secret | A hidden field, revealed on demand |
| Database view | A view over a folder (see Databases) |

**Layout.** Every block is either **flow** (sits in the text like a paragraph) or **free** (anchored to a block, with an offset, size and layer, so it moves when the text above reflows). Pen writing between lines, a sticker on a corner, a circled word and an image beside a paragraph are all free blocks. A canvas-style note is just a note whose blocks are mostly free.

**Ink is the hardest part.** Ink anchored to reflowing text is the main technical risk. Stages: (1) inline ink blocks and free image and sticker blocks; (2) free ink anchored to the nearest block; (3) handwriting that reflows with the text, only if it proves worth it.

**Kinds are templates.** A kind (Note, Sheet, Pass, Canvas, Date, Drawing, Form) is a starting arrangement: which blocks it begins with, default fields, an icon and a tint. It does not change storage or the editor. Browse views show what a note mostly contains (a table preview, a pass card, a drawing) so notes still look different in lists. "Book" and "Budget" are not kinds: a book is a published folder, a budget is a Sheet template.

**Templates.** A template is a note flagged as one. Using it copies the note with fresh ids and dates. Built-in kinds are templates we ship; users can save their own.

**Tags.** A set of tags on a note, each merging on its own.

**Links and backlinks.** A link holds the target's id, so renaming never breaks it. Backlinks are computed in Rust from the index and never stored on the target. A **graph view** is drawn from links, tags and folders, and costs the format nothing.

**Note embeds.** A block holding the target's id, shown live. It needs a cycle guard, and shows a placeholder if the target is trashed or purged.

**Databases.** A folder can carry a **schema** (typed properties) and **views** (table, board, calendar, gallery, list). Its rows are the notes inside it, and their values live in each note's `props`. A database is therefore an ordinary folder that you can also open as one. A **smart folder** is a folder whose contents come from a saved query.

**Capture.** A web clipper, document scan, voice note and the share sheet all land as notes with attached files in an **Inbox** folder, with a `source` field. Built after the core is stable, and it needs no format change.

**Plugins are ours.** There are no third party plugins and no new code path. A "plugin" is a block type, a command or a view that we ship, registered in the same registry the built-in blocks use. Block type ids are namespaced strings (`core.table`, `core.sticker`) so the format can grow without a change. An unknown block is kept and shown as a placeholder.

**Rules**
- The note stores a `bodyType` (today only `blocks`). A note with an unknown body type opens as a locked placeholder that keeps all its data and can still be copied. It never opens as plain text.
- A note, or a secret block inside it, can be **sensitive**. Sensitive content is left out of the search index, hides until revealed, and cannot be published: a note with a secret block cannot be published, and embeds and links never leak a sensitive note's title into search or a publication.
- Reminders are local notifications that each device schedules from the synced data. There is no server and no account. Known limit: a device that has not run the app since a sync may not have scheduled one yet.
- Derived values ("turns 34", "in 12 days", backlinks) are computed when shown and never stored.

## The three layers

| Layer | Account? | What it holds | Who can read it |
|---|---|---|---|
| **Notebook** | Never | All notes, sealed in `.notes/`, plus a readable mirror on each device | Sealed part: only someone with the key. Mirror: anyone with the device |
| **Remote** | Only for Notables Cloud | Copies of sealed files | No one but the owner. A remote never needs the key |
| **Publication** | Yes | Plaintext chapters chosen for publishing | The public, with chapter gating |

The notebook is complete without the other two. Remotes and publication are additions, not foundations.

## Rules

**Notebook**
- Created automatically on first run as `~/notables/`. The user may point to any other folder.
- Devices are the source of truth. A copy on a device is complete and works offline.
- The key is made on the device and kept in its keychain (iCloud Keychain syncs it between Apple devices). It is never derived from PassID and never in `.notes/`.
- Recovery words are optional and offered once, calmly. Losing every device and the words means losing the notes, and the app says so plainly.
- Sensitive notes, secret blocks and locked items can never be published, are left out of the search index, and are never written to the readable mirror, so a mistake cannot leak them.

**Copying and sync**
- Photocopy: one tap exports a zip. A zip or folder can be opened as a notebook on any device.
- A remote is any place that can list, read and write files. Because every device writes only its own immutable files (spec 0002), no remote needs merge logic.
- Remotes, in the order they would be built: a pointed folder (covers iCloud Drive, Dropbox, Syncthing, a USB stick), Notables Cloud (R2 behind a Worker, PassID login), an S3 compatible bucket (bring your own). **A remote receives only sealed files.** The app copies `.notes/` content there, so the notebook folder and its readable mirror are never what a sync tool watches, like a git working tree and a bare remote. The notebook folder itself must not live in iCloud, Dropbox or similar: the app detects that and keeps the mirror off there (spec 0002, AC-17).
- Third party connectors beyond these are the user's to set up. A user who wants git or GitHub can run `git init` in the notebook folder. Notables builds no GitHub connector.
- Sync is automatic when a remote is connected. There is no button and no conflict screen.

**Honest copying, without nagging**
- Settings holds one quiet line: "Last copied: never / 12 days ago".
- The first time a note is created the app says once that notes live only on this device and can be copied from Settings.
- The only reminders allowed are before irreversible actions: uninstall, wipe, switching notebook folder.

**Publishing**
- Publishing is a state of a folder, not a separate app. The notebook records where a book came from so republishing is one action.
- Publishing makes a one-way, versioned plaintext snapshot on the platform. The encrypted notebook is never made readable and never syncs to the platform.
- The platform always holds the published copy. It enforces chapter gating (first 3 chapters open to everyone, the rest need sign-in), reporting and bans under the originality policy, and ties ratings and comments to a chapter version. Readers never read from an author's own storage.
- Comments, likes and statistics flow back to the author but are not written into the notebook.
- Web is the public reader, marketing site and author console. It is not a notes surface.

## Where this touches existing work

- **Spec 0001 and scope features 1 and 9:** desktop first stays, but sync (feature 9) becomes "remotes", and a pointed folder is the first remote.
- **Spec 0002:** rewritten around one block document: `bodyType` (today `blocks`), flow and free layout, tags, links, embeds, folder schema and views, the sensitive flag, and no "book" or "budget" kinds.
- **Spec 0003 (revised 2026-12-04):** one plain file `notebook.json` replaces `keys.json`, recovery becomes 5 generated words (24 words advanced), locked items add a second seal. Apple key sync stays an iOS convenience.
- **Scope features 3, 9, 10, 11, 12, 18:** reworded to match this file. Tags and links, databases, and templates are added as features.
- **Design canvas:** the two-sides switch (Notes and Reader) already matches this model.

## Open decisions

1. **Android auto-sync.** There is no equivalent to the iCloud toggle. By default Android users copy the notebook or point to a folder. Decide whether anything extra is needed for the first release.
2. **Published content.** Whether chapters can contain ink, free blocks and embedded notes, or only text and images.
3. **Narration.** Whether audio is generated per publish or on demand.
4. **Notables Cloud limits.** Quotas and pricing, and how a user leaves (export and disconnect).
5. **Pointed folder safety.** How to behave when a pointed folder is on a drive that disappears (USB removed, cloud folder offline).
6. **Shared notebooks.** A later possibility using the same merge machinery. Out of scope until the single-owner notebook is solid.
7. **iOS iCloud.** Whether Tauri mobile can reach the iCloud container, or a native plugin is needed.
8. **New device without Apple Keychain.** Approval from a nearby device with a short code, over an encrypted local channel, is the proposal. It needs spec 0004 (remotes), which also covers Notables Cloud quotas, image compression and same network sync.
9. **Mirror edge cases.** How outside edits merge with edits from another device, behaviour when the notebook folder sits in a synced place, and name rules per OS (spec 0002 follow-ups).

## Build order (feel first)

1. Local notebook: create, edit, search, one-tap photocopy.
2. Open a notebook from a zip or a folder.
3. Add a pointed folder as the first remote (the app copies sealed files there; the notebook stays local).
4. Phone defaults per platform.
5. Notables Cloud, then bring-your-own bucket.
6. Publication and the reader.

Everything after step 3 is added only once the notebook already feels finished by itself.
