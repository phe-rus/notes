# 0006. One motion language, one size scale and one floating-surface recipe for the editor

**Date**: 2026-12-05
**Status**: Accepted

## Summary

The editor looks like the board but does not yet feel like one product. Three motion styles coexist, sizes are chosen per call with overrides, floating panels each look different and can overlap, and most things the editor shows appear without arriving. This spec fixes four rules: how things move (named PassUI tokens only), how big controls are (three contexts, two pointer types), what a floating surface is (one recipe, one visible at a time), and how new content arrives (it animates in, takes the caret and scrolls into view). It changes no document format and no storage.

## Standard definition

### 1. Motion

Only PassUI tokens from `@passui/tokens/theme.css`. A raw `cubic-bezier(...)`, a literal `ms` value or a library default is a defect.

| What moves | Token | Shape |
|---|---|---|
| A control answering a press (Button, Toggle, ToggleGroup, SwatchPicker, Progress wake) | `--spring-snappy` (what PassUI already applies) | Never overridden, never given a CSS transition on the same property. |
| A surface anchored to a point enters or leaves (popover, slash menu, writing pill hand-off, table row of the pill) | `--duration-fast` (200ms) with `--ease-standard` | Opacity 0 to 1 and a 6px move with scale .97 to 1 toward its anchor. Leaves in reverse, at `--duration-instant`. |
| A block arrives in the document (clip, link card, handwriting page, table, picture) | `--duration-normal` (300ms) with `--ease-standard` | Height opens from 0 with a fade. The caret lands on the line below as it finishes. The view scrolls the block into view. |
| A note opens or another note replaces it | `--duration-fast` | The page fades in. The editor is not torn down and rebuilt in view; its state is swapped. The sidebar highlight and header title spring (PassUI default). |
| Text in the editor | none | Words, caret and selection never animate. Only chrome moves. |
| `--ease-emphasized` and `--spring-bouncy` | not used in the editor | Reserved for moments of confirmation elsewhere. |

- **One owner per property.** A property is animated by a spring or by a transition, never both.
- **motion/react** is used only where an exit must be played. Its curve is `--ease-standard` and duration `--duration-fast` (the ink bar already uses the same numbers, hard coded), and the app wraps it in `MotionConfig reducedMotion="user"`.
- **Reduce Motion:** every row above falls back to opacity only at `--duration-instant`. No scale, no height, no scroll animation (the scroll jumps).

### 2. Size scale

Controls take their size from where they sit and from the pointer. The choice lives in one place; no `size-*!` override and no per-icon size.

| Context | Fine pointer | Coarse pointer | Used by |
|---|---|---|---|
| Inline in content | control 26 (`icon-xs`), icon 16, text caption | control 34 (`icon`), icon 18 | clip play, link card, "More room" |
| Floating tool | control 30 (`icon-sm`), icon 18, stroke 2 | control 38 (`icon-lg`), icon 20 | writing pill, table row, handwriting bar |
| Active canvas (handwriting open) | same as floating tool | same as coarse floating tool (38) | handwriting tools |

- A tool bar is internally uniform: toggles, icon buttons and text buttons in one bar share one size. Done and More room match the tools beside them.
- Icons carry the size through a `size-*` class (PassUI's Button forces 14px on any SVG without one), and a stroke of 2 for the editor. This is set once in the shared `IconButton`, not at each icon.
- Coarse pointer is detected with the media query `(pointer: coarse)` through one shared hook. Nothing else reads the pointer.
- Colour: controls on a surface take `text-label` (secondary only for disabled or tertiary hints), active states take the accent soft fill. No colour is chosen against a guess of the background; tokens carry light and dark.

### 3. Floating surfaces

- **One recipe:** the sidebar's tone (`bg-sidebar` at 90%) with a backdrop blur, a 0.5px `separator` rim, one soft shadow, fully rounded, 6px padding. It must never match the page colour behind it, and shadows stay light. No stacked heavy shadows, no PassUI `glass` sheen on it.
- **One bar at a time.** While a handwriting page is active, the writing pill leaves (it does not just sit under the handwriting bar) and returns when the page is done. The table row is a second row of the pill, not a second pill.
- **Clearance:** the page keeps bottom space equal to the pill height, its offset from the edge and 16px, so the last line always sits above the pill.
- **Anchored menus** (slash, link) are PassUI Popover content on a virtual anchor at the caret rectangle. They flip and shift to stay inside the window, cap their height to the space available, track scroll, and highlight by keyboard first (a still pointer does not steal the highlight).

### 4. Arrival, caret and scroll

- Inserting a block follows the "block arrival" row, then puts the caret on the line below and scrolls it into view with the page's own scroll, not a jump.
- A new note opens with the caret in the Title line and the hint visible, with no flash of the previous note.

### 5. Page match to the board

- Reading column content width 552 (board: max 600 with 24 padding) and `#tags` coloured in the text (Lexical hashtag node). A separate tags line under the title is dropped: no board draws one and it would repeat what the text already shows.

### 6. Save path, for the feel of typing

- The note's name in the sidebar and header follows the Title line on every edit, from the local copy, with no wait. Only the write to storage is debounced (400ms) and flushed on blur and leave.
- Photos and clips are stored as files and referenced by id (the Rust store from spec 0002), so a save never serializes media.

## Decision

Springs for controls, quick eased fades for surfaces that appear, and stillness for text. This is the recommendation in the rationale; it is "Proposed" until approved, and the numbers above are the starting values to confirm in the real window.

## Consequences

- One small set of tokens and a shared size hook replace overrides in the toolbar, the handwriting bar, the slash menu and the audio clip.
- The slash menu and link popover are rebuilt on PassUI Popover; the handwriting bar loses its glass look; the writing pill hands off while drawing.
- A note switch swaps editor state instead of remounting it.
- Moving media to files waits on the Rust store.

## Follow-up

Checked in the real window, not by tests: open and leave notes, insert each block type, open the slash menu near the bottom edge and after scrolling, draw with the pill hidden and back, toggle Reduce Motion, switch dark and light, emulate a coarse pointer, and type quickly while watching the sidebar name.

## Status (2026-12-05, later)

Beyond the original steps: the Aa menu is now a specimen sheet (styles, nine bundled fonts shown in their own faces, three spacings), paragraph rhythm follows the chosen spacing, tags are coloured pills from a name hash, numeric table cells align right, and table formulas (`=SUM(B2:B5)` and friends) show their result until focused. Owner feedback still open: table resize and a table audit, and a feel pass (transitions, motion, Apple appeal, ideas borrowed from TipTap on Lexical). See `docs/progress.md`.
