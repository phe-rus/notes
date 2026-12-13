# 0009 Rationale: Books, reading and listening

> Owner direction updated2026-12-13: [Consumer Books plan](consumer-books-plan.md) supersedes conflicting folder/import/publishing assumptions below. Books is the reading side; Notes owns authoring and www owns publication. The updated implementation plan is pending approval.


## Context

> ⚠️ Premise note: this topic spans several separate decisions (the book model, the reader, file formats, the voice, manga, periodicals). Left as one build it would produce a long stretch with nothing finished to check. The spec therefore fixes the shared model and the first four slices in full, and leaves manga and periodicals to child specs when their slices start.

Notables is a private, sealed notebook. The product model already says a book is a folder and its notes are the chapters, with publishing as a later state of that folder. The app has placeholder book routes and a set of design boards (Library, Reader, Book setup, Structure, Contents, Originality, Folder as a book) but no working book features, and the `features/books` folder is empty. Scope feature 26 asks for a person to add, read and resume a real book, create a real manuscript output, and play and resume audio, with no placeholder success states.

Real constraints shape the design. Notes already hold one sealed body each, with a light list that sends only a bounded start of the text, so a book must not need the whole text of every chapter in memory. A single note of 60,000 words opened in the editor took about 1.6 seconds and froze one frame for 1.4 seconds, so a reader cannot simply reuse the editor for long chapters. The person wants the older Notables' natural offline voice, installed once, preferably straight from its source, and wants the app to stay small and never lag. The person wants every common book format to be possible, and publishing to other platforms to come later.

If nothing is decided, the reader and listening would be built screen by screen from the boards, each inventing its own storage for position, chapters and files.

## Options considered

### Option 1: A book is a folder with a `book` setting, built into the existing core and UI

The folder gains a sealed `book` setting like `database`. Chapters are notes in tree order. The reader, import, export and the voice are added in the Rust core and the current web UI, in slices.

**Pros**:
- One model, so search, history, tags, sealing and readable copies already apply.
- No new service, account or storage format.
- Slices can each be tried in the live window.

**Cons**:
- Adds native weight (voice runtime, typesetting) to the app.
- Anchors and reading state need careful design.

### Option 2: A separate books store beside the notes

A new table of books, chapters and files, with its own reader data.

**Pros**:
- Clean separation and fast structured queries.

**Cons**:
- A second source of truth that disagrees with the folder tree when a note is moved or deleted.
- New sealing, history and sync paths to build and keep correct.

### Option 3: Treat imported books as opaque files read in place

Keep the original file and render it directly, with no conversion.

**Pros**:
- Perfect fidelity to the source layout.

**Cons**:
- Not searchable, highlightable or narratable by our own tools without extra work for each format.

### Option 4: Hosted voice and hosted conversion

Narration and format conversion done by a service.

**Pros**:
- Smallest app, best voices without local compute.

**Cons**:
- Needs accounts, cost and an upload of private text, which breaks the private, local first promise.

## Rationale

Option 1 follows the product model already agreed and the pattern the app already uses: `database` on folders, reserved note keys such as the word goal, and per device sealed files from spec 0002. That keeps a book inside the same sealed store, history and mirror, instead of adding a second world to maintain (Option 2). Converting imports into chapter notes (against Option 3) is what lets search, highlights, history and narration work on every book with one code path, while the original file is kept sealed so nothing is lost. A hosted voice or converter (Option 4) is ruled out by the privacy promise and by your wish to carry no hosting cost.

The voice choice follows your instruction: best quality, installed once offline, updatable, and fetched straight from the source. Supertonic 3 is the voice you remember from the older Notables. It is small, calm and CPU only, and its current version covers 31 languages. Its main risk is that one source reports its repository as archived. Pinning exact revisions and SHA 256 checksums in the app makes that harmless for existing installs, a system voice remains the fallback, and an ordered `sources` list lets a mirror be added later. Kokoro 82M is the credible alternative, with more voices in fewer languages, but its phonemizer is GPL, which complicates shipping. Both can sit behind one engine interface later.

Running the model must not lag the app or bloat it. Inference runs off the UI thread, one sentence ahead of playback, the runtime loads only on the first Listen, and the model unloads when idle. The remaining size cost is unknown until built, so the spec states a 40 MB budget measured per platform, rather than promising a number it cannot know. The same discipline covers the typesetting library for PDF export: Typst is the leading candidate, and a spike must pass the budget first.

The reader avoids the editor's weakness with long chapters by rendering only the section in view. Positions and highlights use text anchors with a quoted fallback rather than page numbers or Lexical keys, because pages change with font and window size and node keys do not survive a session.

The staging follows what can be verified. Text books, reading, resume and export give a complete path first. Imports come next, since they feed the reader and reuse the chapter model. Manga and periodicals need their own layout work and are specified when reached.

Apple's approach was your tie breaker in several places: scroll and page flip both exist, reading state and listening position sync, and narration is not saved as a file.

## References

**Project sources**:
- Spec 0002 (folder format, per device files), spec 0006 (editor feel), spec 0007 (light list, reserved keys, search), spec 0008 (sensitive notes).
- The saved design boards in `snapshots/canvas/project`: PhoneBookSetup, PhoneBookStructure, PhoneBookToc, PhoneBookFolder, PhoneBookDisclosure, PhoneReader, PhoneLibrary and the Site reader flip boards.
- The earlier app's spec for the natural voice, `~/pherus/notables/docs/specs/www/0001-natural-voice-on-device/`, whose pack, checksum and fallback ideas are reused, minus its hosting.
- The scale check recorded in `docs/progress.md` (2026-12-08).

**Practices and standards**:
- W3C text quote selector style anchors for highlights.
- Staged, all or nothing import with archive limits against zip path traversal, expansion bombs and XML entity expansion.
- Verify every downloaded file by checksum before use.

**Links** (from the web search run during this design, not fetched again):
- Supertonic 3 model card and licence: https://huggingface.co/Supertone/supertonic/blob/main/README.md
- Supertonic 3 on Hugging Face (one of several mirrors found, official repo named `Supertone/supertonic-3`): https://huggingface.co/i2so/supertonic-3
- Kokoro 82M model card: https://huggingface.co/hexgrad/Kokoro-82M
- Kokoro ONNX files: https://huggingface.co/onnx-community/Kokoro-82M-ONNX
- Rust Kokoro implementation, with espeak ng: https://docs.rs/crate/kokoroxide/0.1.4
- Comparison of open source speech models: https://pinggy.io/blog/best_open_source_self_hosted_text_to_speech_models/
- Typst as a Rust library: https://docs.rs/crate/typst-as-lib/latest
- EPUB and MOBI reading crate with a DRM guard: https://docs.rs/crate/ebook-rs/0.13.9
- Registry pages for the installed skills: https://skills.sh/lucifer1004/claude-skill-typst/typst · https://skills.sh/aliceisjustplaying/claude-resources-monorepo/epub · https://skills.sh/anthropics/skills/pdf

## Evidence

**Voice landscape, as found 2026-12-08**:
- Supertonic 3: about 99M parameters, 31 languages, OpenRAIL M licence, sample code MIT, official ONNX files. One source says its repository was archived and support ended; others still list it as current. Pin and verify.
- Kokoro 82M: Apache 2.0, 54 voices in 8 languages, ONNX in several precisions, a Rust crate exists. Needs the GPL espeak ng phonemizer for most languages.
- Others seen and not chosen: Kitten TTS (small, multilingual, Apache 2.0), Piper (GPL 3 or later), XTTS v2 and F5 TTS (non commercial licences).

**Scale check (measured in the live window)**: a 65 item notebook of about 75,000 words listed in 342 KB after the light list change; the 60,000 word chapter opened in about 1.6 seconds with a 1.4 second frozen frame, while typing in it stayed fast (median 24 ms). This is why the reader renders by section.

**Unmeasured and said so**: the installed size added by the voice runtime, the typesetting library and a MOBI crate. The spec sets a 40 MB budget and requires measuring each before adoption.
