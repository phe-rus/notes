# 0008. Sensitive notes with explicit reveal

**Date**: 2026-12-08
**Status**: In Progress

## Summary

Use the existing whole note sensitive flag through the existing sidebar note options. Sensitive notes keep their title and place in the notebook, hide their content until Reveal is selected, and contribute no readable mirror or discovery content. The owner approved the recommended simple Reveal behavior with “proceed”.

## Decision

Reuse the stored `meta.sensitive` boolean, Rust commit path, in memory search index, PassUI menu and buttons, and existing query refresh conventions. This slice covers notes only. Separate passcodes, sensitive folders, secret blocks, automatic classification, and removal of earlier user copies are outside it.

## Requirements

- **AC-1**: A file's existing options offer Mark sensitive and Remove sensitive marking. The change flushes pending editor writes, persists through the existing sealed document and refreshes discovery caches. Ordinary notes remain unchanged.
- **AC-2**: Marking sensitive preflights and removes that note's unchanged generated Markdown and image copies. Outside edits block the operation with visible feedback. Unrelated files stay. Removing the marking regenerates the ordinary mirror unless notebook Private is on.
- **AC-3**: Shared list entries carry no sensitive body text, properties or reference list. Cards show Sensitive note instead of content. Search, tags, graph, references and template choices exclude sensitive content.
- **AC-4**: Each opening starts concealed. Reveal mounts the usual editor; leaving and reopening conceals it again. History and outline are unavailable until Reveal. Reveal grants no extra password protection and changes no stored note content.
- **AC-5**: The same actual desktop demonstrates mark, hidden preview, missing search result and mirror, reveal, reopen, persistence and reversal. No written tests, Python, new dependencies or additional simultaneous windows.

## Value sources and interface

The title, id, folder and flag come from the stored artifact. Concealment is temporary application state keyed by note id, cleared on leaving the note. Body loading stays in the existing body query and begins after Reveal. `set_artifact_sensitive(id, sensitive)` accepts a boolean for a live file and returns a redacted list entry. Its Rust implementation uses the existing atomic sealed commit, index update and mirror manifest/fingerprints. A failed cleanup returns the existing structured error without committing the flag. The frontend uses its existing error toast and refreshes list, search, graph and connections.

## Build plan

- [ ] Persist the flag and safely remove generated copies (AC-1, AC-2).
- [ ] Redact list content and compose the existing options, preview and reveal gate (AC-1, AC-3, AC-4).
- [ ] Check the bounded flow in the existing scratch desktop and record evidence (AC-5).

## Rationale

The sensitive field and discovery filters already exist. Exposing them completes a bounded privacy flow without adding another encryption mechanism or changing the header. The stored document remains intact; the shared list becomes safe for previews and tags. Reveal addresses accidental display rather than access by someone using the unlocked device.

## Consequences

Titles stay visible so users can find the note. Existing backups and text deliberately copied into other ordinary notes remain separate copies. A simple Reveal is not a second lock. Platform qualification beyond the current desktop remains open.
