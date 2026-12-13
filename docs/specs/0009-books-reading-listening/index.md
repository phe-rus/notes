# 0009. Books, reading and listening

> Owner direction updated2026-12-13: [Consumer Books plan](consumer-books-plan.md) supersedes conflicting folder/import/publishing assumptions below. Books is the reading side; Notes owns authoring and www owns publication. The updated implementation plan is pending approval.


**Date**: 2026-12-08
**Status**: Proposed

## Summary

A book is a folder in your notebook, and its notes are the chapters. This spec adds what a folder needs to act like a book: a details page, a contents list with Draft and Ready chapters, a real reader (page flip by default, scroll as a choice) that remembers your place, imports of other people's books, exports of your own, and a natural offline voice that reads a chapter aloud. Everything stays sealed on your device. It lands in five usable slices, so something finished can be tried in the window after each one.

## Structure

This is one build spec, sliced in the Build plan. Two parts are heavy enough that they get their own child spec when their slice starts, so they are listed here but not written yet:

- Manga pages and the reader for them (slice 3). Decision it supports: AC-14.
- Periodical layout with columns and issues (slice 5). Decision it supports: AC-22.

## Requirements

**User stories**:
- As a writer, I want to turn a folder of notes into a book with chapters in order, so that my writing has a shape I can read and send to others.
- As a reader, I want to read a book in a page flip reader that remembers where I stopped, so that I can pick it up on any day.
- As a reader, I want to bring in an EPUB, text, Word, Kindle or PDF file and read it next to my own books, so that everything I read is in one place.
- As a listener, I want a calm, natural voice to read a chapter aloud, offline, so that I can listen while my eyes rest.
- As a writer, I want to export chosen chapters as EPUB, DOCX, PDF, Markdown or text, so that I can share a real manuscript.

**Acceptance criteria**:

Books and contents
- **AC-1**: A folder is made a book in one step from its menu ("Make this a book"), which opens the book page on the folder itself (no dialog). The details (title, subtitle, series and number, kind, language, reading direction, synopsis, genres, tags, content warnings, cover image or generated cover, release plan, support link, originality, credits) are edited on that page with autosave and stored as a `book` setting on the folder, sealed with it. A Manuscript folder is created if absent. The pen name belongs to the author profile once accounts exist, not to the book. The page header has no Search or New note control. Removing the setting leaves every note untouched. A book cannot sit inside another book.
- **AC-2**: A book is a workshop; only the Manuscript is published. The book page has tabs Overview, Manuscript, Front and back, Publishing, Preview. The Manuscript tab shows notes under the Manuscript folder as a free tree: folders are optional groups at any depth (volumes, parts, seasons or none), each with its own cover, ready and word counts, and a menu (rename, add, mark all Ready, move up or down, delete to Recently deleted). Each note has Draft or Ready, a word count and the same menu; a progress strip shows N of M ready. Sub-notes of a note, and notes tagged `notables:matter`, are never chapters. Never assume volumes or chapters; wording follows the kind. Each chapter has a state, Draft or Ready (default Draft), and a free marker. Each chapter has a state, Draft or Ready (default Draft), and a free marker. Reordering uses the existing sibling order. Moving a note out of the book removes it from the contents.
- **AC-3**: A sensitive folder or note is never shown as a book card, never narrated, never searched, and needs Reveal before export.

Reading
- **AC-4**: The reader opens a chapter from its saved note body, in page flip mode by default, with scroll as the other mode. Font, size, spacing, theme and mode are one device wide look for every book, kept on the device.
- **AC-5**: Closing and reopening the app returns to the same chapter and the same place, within one screen of where you stopped. The position is saved in the sealed notebook as one record per book per device, and across devices the newest position wins.
- **AC-6**: Bookmarks and highlights (color, optional note) can be added and listed per book. A highlight survives edits to text around it, and if its place is lost it falls back to its quoted text.
- **AC-7**: Home shows Continue reading. Library lists your books and imports with cover and progress. Search finds text across books and opens the reader at the match. Only these three tabs exist; Store and Audiobooks are not shown.
- **AC-8**: A chapter over 20,000 words shows its first screen in the reader in under one second, because the reader renders only the section in view.

Export
- **AC-9**: Export opens a checklist of chapters, defaulting to every Ready chapter in tree order, with Draft chapters addable. The file type is EPUB, DOCX, Markdown bundle or plain text. Front matter (title page, contents, credits) comes from the book settings. The file is written through the native Save dialog, in one atomic step, and success is shown only after the file exists on disk.
- **AC-10**: PDF for print is typeset in the core with a title page, contents, running heads and embedded fonts, looking the same on every platform. It is adopted only if the measured growth of the installed app stays within the size budget set in Decisions below.

Import
- **AC-11**: EPUB, plain text, Markdown, DOCX and unprotected MOBI or AZW files import through the native Open dialog. Each becomes a book folder of chapter notes (EPUB by its table of contents, DOCX by Heading 1, text by headings, otherwise one chapter). The original file is kept as a sealed attachment and the book is marked Imported. A protected Kindle file is refused with a plain message and nothing is created.
- **AC-12**: Import is safe and all or nothing. Files over 300 MB, archives over 20,000 entries, over 1.5 GB unpacked or over 200 to 1 compression on one entry are refused. Paths that leave the archive, and XML that expands entities, are rejected. A failure at any point leaves no partial book.
- **AC-13**: A PDF opens in a page reader with selectable text and its own saved position. "Make a text copy" extracts its text into a normal book of notes. An Imported book can be read, listened to, highlighted and exported, and can never be published.

Manga and periodicals
- **AC-14**: A manga chapter is a note of ordered image page blocks. The reader shows one or two pages per screen, left to right or right to left by the book's direction, and offers no narration for it.

Listening
- **AC-15**: Listen reads the chapter aloud. With the natural voice (Supertonic 3) installed it uses it for covered languages, otherwise the best system voice. The current sentence is highlighted and the reader keeps it in view, turning the page itself.
- **AC-16**: Controls are play, pause, speed (changes pace, not pitch), voice and a sleep timer (a number of minutes or the end of the chapter). Media keys work while the window is in the background.
- **AC-17**: The first Listen without the voice pack installed explains what the voice is and its size, then offers: download and wait, listen with the system voice while it downloads, or do not download (remembered, and changeable in Settings > Listening).
- **AC-18**: The pack downloads straight from its pinned source, resumes after interruption, and counts as installed only when every file matches its built in SHA 256. Settings > Listening shows state, size, Download, Delete, Retry and update. The OpenRAIL M licence opens from its row. On phones it waits for an unmetered connection unless the person allows mobile data.
- **AC-19**: Narration never freezes the interface. Inference runs off the UI thread, speech starts within about one second of pressing play on a mid range laptop with the model warm, no UI frame during playback is held over 100 ms by it, and the model unloads after 10 minutes without use.
- **AC-20**: Listening position is saved separately from reading position, and resumes the same way. The player shows that the voice is synthetic. No narration audio is ever written to disk.

Cross cutting
- **AC-21**: Originality (own, public domain, used with permission), its source and proof, and image credits are stored on the book and editable. Nothing is enforced or claimed as verified until publishing is designed.
- **AC-22**: Newspaper and magazine books (kind periodical) support issues as chapters, sections, and two to four columns in the editor and the reader. A child spec fixes the details when slice 5 starts.
- **AC-23**: All book content, covers, imported originals, reading state and highlights are sealed. No plaintext index is written. Exported files are plaintext by the person's choice, and the export dialog says so.

## Decision

**Chosen option**: A book is a folder with a `book` setting; the reader, import, export and narration are built in the Rust core and the existing web UI, in five slices, with no new service or account.

**Implementation skills**: `typst` (`lucifer1004/claude-skill-typst`, `.agents/skills/typst/`) for the PDF slice if Typst is adopted · `epub` (`aliceisjustplaying/claude-resources-monorepo`, `.agents/skills/epub/`) for EPUB structure rules · `pdf` (`anthropics/skills`, `.agents/skills/pdf/`) for PDF background only, since its scripts are Python and this repo does not use Python. All three were installed from the registry and not yet reviewed, so read each before relying on it. Also `passui` (`.agents/skills/passui/`) for every screen and `tanstack` for queries.

Settled recommendations (pick, why, runner up):
- **Voice engine**: Supertonic 3 first. It is calm, human, runs on CPU, covers 31 languages and has no GPL phonemizer. The runner up is Kokoro 82M, which has 54 voices in 8 languages but needs the GPL espeak ng phonemizer. A second voice pack is possible later through the same engine interface.
- **Voice runtime**: the `ort` crate (ONNX Runtime bindings), CPU only, pinned to an exact version, with the native library loaded lazily on the first Listen and kept out of startup. It runs the published ONNX files unchanged. Runner up: `tract`, which has no native library but is slower and may lack operators the model needs. Its added size is not yet measured; the size budget below governs it.
- **Voice source**: the app carries a small built in manifest listing each file, its exact revision on the model's official Hugging Face repository (`Supertone/supertonic-3`) and its SHA 256. The manifest has an ordered `sources` list so a mirror can be added later without changing the code. Runner up: our own host, which you want to avoid.
- **Size budget**: voice runtime, PDF typesetting and file format crates together add no more than 40 MB to the installed app, measured per platform before each is adopted. The voice model itself is a download, not part of the app.
- **PDF reading**: pdf.js in the web layer, loaded only when a PDF is opened, with a worker so the UI stays free. Runner up: PDFium, which is faster but is a large native library on every platform.
- **EPUB and DOCX**: read and written in Rust with the `zip` and `roxmltree` crates and small hand written templates. MOBI and AZW3 reading uses one maintained crate chosen at slice 2 by a size and maintenance check; if none passes, MOBI waits with a clear message and the rest of slice 2 ships.
- **PDF export**: a typesetting library in the core. Typst (`typst-as-lib`) is the leading candidate and must pass the size budget in a spike before adoption; the runner up is a plain PDF writer with simpler layout.
- **Page flip**: implemented with CSS columns and scroll snapping in the web view, recomputed when font, size or window changes. The saved position is an anchor plus a ratio, never a page number.
- **Anchors for position and highlights**: block index, character offset, plus the quoted text with a little text before and after it, in the style of the W3C text quote selector. Lexical node keys are not stable between sessions, so they are not used.
- **Imported chapters**: staged in memory, then written in one commit so import is all or nothing. Images use the existing import compression.
- **Narration delivery**: the core splits text at sentences (about 300 characters at most per piece), synthesizes one piece ahead of playback, and returns raw float samples over binary IPC to Web Audio. Pause, speed and volume stay in the web layer.
- **Where reading state lives**: sealed per device files beside the notebook, merged by union on id with the newest position winning, matching the per device files in spec 0002.
- **Reader look default**: the note typography (Newsreader), paper theme, 18 px, page flip.

## Rationale

Reasoning, options and references: see [rationale.md](rationale.md).

## Feature design

**Data model sketch**:

| Entity | Where it lives | Fields | Rules |
|---|---|---|---|
| Book | `book` setting on a folder, beside `database` | `title`, `penName`, `kind` (novel, lightNovel, collection, manga, periodical), `synopsis`, `language` (BCP 47), `coverBlobId?`, `levels` (names such as Volume, Chapter), `direction` (ltr or rtl), `originality` (own, publicDomain, permission, `source?`, `proofBlobId?`), `credits[]` (`blobId?`, `text`), `sourceBlobId?`, `sourceFormat?`, `imported` (bool) | No book inside a book. A folder without it is ordinary. Imported books cannot be published. |
| Group | A folder under the Manuscript, at any depth | its name, order, optional `notables:cover` (blob id) | Optional; the author's own shape (volume, part, none). |
| Chapter | A note under the Manuscript whose parent is not a note | reserved keys `notables:chapter-state` (draft or ready) and `notables:free` (bool) | Order is the existing sibling order. Sub-notes are ordinary notes linked from a block in the parent and are never chapters. |
| Matter page | A note in the book folder with `notables:matter` = copyright, dedication, epigraph, foreword, acknowledgments, aboutAuthor, alsoBy, front or back | the slot name | One per named slot (front and back repeatable). Shown opening or closing the book, never counted as a chapter. |
| Book extras | In `book` | `subtitle`, `series`, `seriesNumber`, `genres`, `tags`, `warnings`, `numbered`, `releaseMode` (serial or all), `releaseCadence` (ready, daily, weekly), `freeCount` (3 to 10000), `supportLink` (https only) | Validated in the core. `penName` and `levels` stay in the struct but are not edited on the page. |
| ReadingState | Sealed per device file, one record per book | `bookId`, `position` (`chapterId`, `anchor`, `ratio`), `listening` (`chapterId`, `sentence`), `bookmarks[]`, `highlights[]` (`id`, `chapterId`, `anchor`, `quote`, `color`, `note?`, `createdAt`), `finished[]`, `updatedAt` | Merge across devices by union on id, newest position wins. |
| ReaderLook | This device only | `font`, `size`, `spacing`, `theme`, `mode` | One setting for all books. |
| VoicePack | This device | `id`, `version`, `files[]` (`path`, `bytes`, `sha256`), `state` | Loaded only when every checksum matches. |

Relationships: a Folder has zero or one Book. A Book has many Volumes and Chapters through the tree, and many ReadingStates (one per device). A Chapter has many bookmarks and highlights.

**State transitions**:
- Chapter: `draft` to `ready` and back, by the person only.
- Voice pack, per device: `absent` to `asking` (first Listen) to `downloading` to `verifying` to `ready`. `downloading` to `failed` (network, checksum, no space) and back to `downloading` on Retry or next launch. `ready` to `updating` to `ready`. `ready` or `downloading` to `absent` on Delete, which cancels a running download first.
- Import: `staging` to `committed`, or `staging` to `failed` with nothing written.

**API surface** (Tauri commands; the web layer calls them through `invokeCommand`):

| Command | Key inputs | Key outputs | Key errors |
|---|---|---|---|
| `book_set` | `folderId`, `book` or null | updated folder | not a folder, nested book, sensitive, read only store |
| `book_contents` | `folderId` | volumes and chapters with state, words and read progress | not a book |
| `chapter_set_state` | `noteId`, `state` or `free` | updated note | not in a book |
| `reading_state_get`, `reading_state_put` | `bookId`, a patch | the state | unknown book |
| `pick_open_file`, `pick_save_file` | kinds, suggested name | a path or null | cancelled |
| `book_import` | `path` | new book folder id, a report of skipped parts | too large, unsafe archive, protected file, unsupported type |
| `pdf_text_copy` | `bookId` | new book folder id | no extractable text |
| `book_export` | `folderId`, `format`, `chapterIds[]`, `destPath` | the written path and size | reveal needed, write failed |
| `voice_status`, `voice_download`, `voice_cancel`, `voice_delete` | pack id, `allowMetered` | pack state, progress by event | no space, network, checksum, unknown pack |
| `voice_info`, `voice_warm`, `voice_synthesize` | `text`, `lang`, `style`, `speed`, `version` | sample rate, float samples | not installed, unsupported language |

**Value sourcing**:

| Action | Value produced or displayed | Source |
|---|---|---|
| Reader | which chapter and place to open | `ReadingState.position` for this device; if none, the newest across devices; else the first chapter |
| Reader | page size and column count | measured from the reader area and the reader look at render time |
| Library card | progress | finished chapters divided by chapters, from `ReadingState.finished` |
| Library card | cover | `book.coverBlobId`; a generated title card if none |
| Reader | a chapter counts as finished | the reader reaches 98 percent of the chapter, or the person marks it finished; either adds its id to `finished` |
| Search to reader | where the reader opens in a chapter | the first occurrence of the matched words in that chapter's text; the search result carries the chapter id only |
| Contents | words per chapter | `Artifact.words` from the light list (spec 0007 and the light list change) |
| Export | file name | book title plus format extension, editable in the Save dialog |
| Export | chapters and order | the checklist; default Ready chapters in depth first tree order |
| Narration | language | `book.language`; for a plain note, the system locale |
| Narration | voice style | the pack's `defaultStyle` unless the person chose another |
| Narration | speed | the player setting, kept on the device |
| Voice download | file URLs, sizes, checksums | the built in manifest, first entry of `sources` |
| Voice download | free space needed | sum of file sizes minus bytes already in `.part` files, plus the larger of 10 percent or 50 MB |
| Voice download | connection metered | desktop: never; phones: a native check, treated as metered until it exists |
| Import | chapter titles and order | EPUB table of contents, DOCX Heading 1, text and Markdown headings; otherwise the file name as one chapter |
| Import | language | the file's own metadata, else the system locale |
| Highlight | where it sits | anchor (block, offset) plus quote with surrounding text |
| Device id | which reading state file to write | the existing device slot (spec 0002) |

**Key invariants**:
- A folder has at most one `book` setting and never inside another book.
- Everything stored for books is sealed; no plaintext index, no narration audio on disk.
- A chapter appears in a book only through the folder tree. Nothing else records membership.
- A reading state is never lost by a merge: ids are unioned, only position uses newest wins.
- Import and export either finish completely or change nothing.
- The pack is used only when every file matches its checksum.
- Narration of a sensitive note is refused until it is revealed.

**Security model**:
- Single person app; no roles. Nothing leaves the device except the voice pack download, which sends no notebook data.
- Imported files are untrusted: size, entry count, expansion ratio, path traversal and XML entity limits apply before any parsing results are kept.
- The voice pack is verified by SHA 256 before load. The OpenRAIL M licence forbids passing synthetic speech off as human, so the player labels it as a synthetic voice.
- Exported files are plaintext by choice; the dialog says so. DRM protected books are refused, never bypassed.

**Configuration required**:
- None for the app. The built in voice manifest holds the model repository, revision and checksums. A development override `NOTABLES_VOICE_SOURCE` may point it at a local folder, and is ignored in release builds.

**Critical test scenarios**:
- Happy path: mark a folder as a book, mark three chapters Ready, read to the second chapter, close the app, reopen and land on the same place, verifies **AC-1, AC-2, AC-4, AC-5**.
- Happy path: export Ready chapters as EPUB and open the file in another reader, verifies **AC-9**.
- Happy path: import a DRM free EPUB, read it, highlight a sentence, edit nothing, reopen and find the highlight, verifies **AC-6, AC-11**.
- Failure case: import a zip with a path that leaves the folder, and one that expands past the limit; both refused and nothing created, verifies **AC-12**.
- Failure case: kill the voice download midway, restart, resume, and refuse a file whose checksum differs, verifies **AC-18**.
- Failure case: press Listen with no pack and choose to listen with the system voice meanwhile, verifies **AC-17**.
- Performance: open a 60,000 word chapter in the reader and measure first screen time; play narration while scrolling and measure the longest frame, verifies **AC-8, AC-19**.
- Permission: a sensitive book is absent from Library, Search and narration, verifies **AC-3**.

## Build plan

Ordered as thin end to end slices (the project default is not recorded, so this assumes Tracer Bullet). Each slice ends with something to try in the single live window.

Slice 1, write, read, resume and export
1. Add `book` to the folder model with serde defaults, `book_set`, and the light list fields it needs. Make the folder a book in one click and show the book page (Overview tab) on the folder, with the five tabs above; Preview shows the public book page and a Reading view that embeds the real reader. Satisfies **AC-1, AC-3**.
2. Contents page from tree order with chapter state, free marker and word counts, adapted from PhoneBookToc and PhoneBookFolder. Satisfies **AC-2**.
3. Library, Home and Search reader tabs wired to real books, replacing the placeholder `routes/books` screens. Satisfies **AC-7**.
4. Reader for one chapter in scroll mode first, then page flip by default, with the reader look. Section rendering so a long chapter shows its first screen quickly. Satisfies **AC-4, AC-8**.
5. Reading state records and resume. Satisfies **AC-5**.
6. Bookmarks and highlights with anchors and the quote fallback. Satisfies **AC-6**.
7. Export for Markdown and plain text, then EPUB and DOCX, with the chapter checklist and native Save dialog. Satisfies **AC-9, AC-23**.
8. PDF export spike: add the typesetting library on a branch, measure size against the budget, adopt or fall back. Satisfies **AC-10**.
9. Originality and credits on the Book setup. Satisfies **AC-21**.

Slice 2, imports
10. Native Open dialog, staged import for EPUB, text and Markdown, then DOCX, then MOBI after its crate check, with the safety limits. Satisfies **AC-11, AC-12**.
11. PDF page reader in pdf.js, its own position, and "Make a text copy". Imported marking and publish block. Satisfies **AC-13**.

Slice 3, manga (child spec first)
12. Image page blocks in the editor and the one or two page reader with direction. Satisfies **AC-14**.

Slice 4, listening
13. Voice pack manager: built in manifest, resumable download, verification, Settings > Listening. Satisfies **AC-18**.
14. Runtime and synthesis in the core, binary samples to Web Audio, warm and unload. Satisfies **AC-15, AC-19**.
15. Player: follow along, controls, sleep timer, media keys, listening position, first Listen choice, synthetic voice label. Satisfies **AC-15, AC-16, AC-17, AC-20**.

Slice 5, periodicals (child spec first)
16. Column blocks, issues and sections, and the reader and export for them. Satisfies **AC-22**.

## Consequences

**Positive**:
- One model: a book is a folder, so search, history, tags, sealing and the readable copies already work for it.
- Listening is private and offline, with a human sounding voice and no hosting cost to you.
- Each slice can be used and checked alone.

**Negative and tradeoffs**:
- The voice depends on a third party model and a repository one source reports as archived. Pinned checksums and a system voice fallback protect users, but the pack cannot be updated from upstream. A mirror slot exists for later.
- The native runtime and typesetting library add installed size, which is measured against a 40 MB budget and may force trade offs, for example dropping Typst.
- OpenRAIL M adds use restrictions that travel with the voice, including labelling synthetic speech.
- Exporting writes plaintext outside the sealed notebook.
- Anchors that survive edits are more work than page numbers, and highlights can still fall back to quotes.
- A very long single chapter still opens slowly in the editor, which this spec does not fix; the reader avoids it.
- The scope is large. Slices 3 and 5 are intentionally left to child specs.

**Neutral**:
- Spec 0007's light list and reserved note keys are reused; the folder settings gain a second member beside `database`.
- Reading state adds one more sealed file per device.

## Follow-up

- [ ] Write the child spec for manga when slice 3 starts, and for periodicals when slice 5 starts.
- [ ] Publishing to other platforms is out of scope. Later, in Settings, let a person add platforms that accept publications with little paperwork, and default to Notables publications. Needs its own spec.
- [ ] Store and Audiobooks tabs and the Characters board wait for publishing and accounts.
- [ ] Rendering narration to an audio file is a later option. Apple Books does not do it, and it is large and slow.
- [ ] Review the three installed skills (`typst`, `epub`, `pdf`) before use, and note them in the `## Agent skills` section of `AGENTS.md` once that file exists (run `/audit`).
- [ ] Decide how reading state replicates in spec 0004 when remotes and sync are built.
- [ ] Record the voice size, runtime size and PDF library size actually measured, and replace the 40 MB budget with the real number.
- [ ] Add spec 0009 to scope feature 26 and mark its Design it task done.
