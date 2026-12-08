# 0007 · Local notebook capabilities

**Status**: In Progress
**Date**: 2026-12-08
**Authorized**: Owner approved the recommended defaults and asked to proceed.

## Summary

Build history, search, connections, databases and reusable content on the existing encrypted notebook. No account, hosting or new service. Preserve existing design and dirty work. Use complete vertical slices, history first.

## Structure

- [History](history.md): compressed checkpoints, safe restore and settings.
- [Search](search.md): incremental local index and filters.
- [Connections](connections.md): permanent references, backlinks and graph.
- [Databases](databases.md): properties and views over ordinary folders.
- [Content](content.md): reusable templates and compact live embeds.

## Requirements

- AC-1: Retain, preview, compare and restore encrypted versions, saving current content before restore. Keep current folder and properties.
- AC-2: Default automatic history to five minute intervals after a save pause, 30 days and 100 versions per note. Skip unchanged content, compress before sealing, never expire kept versions. Expose policy, usage and cleanup in Settings.
- AC-3: Search locally in Rust, update only changed records, rank title matches first and filter by folder, tag, kind and modification date.
- AC-4: Insert links by note ID, follow renamed targets, derive backlinks and show a graph only when opened. Missing targets remain references with an unavailable state.
- AC-5: A database remains a folder. Define text, number, date and checkbox properties on folders, values on notes, with persisted table/list/gallery preferences, filtering and sorting.
- AC-6: Save and reuse templates with fresh note IDs; insert compact live note embeds without nested editors or recursive rendering.
- AC-7: Existing notes open with defaults for new fields. All persistent content remains sealed; no plaintext index is written. History and derived data cannot resurrect purged notes.

## Decision

Reuse Rust, Lexical, PassUI and TanStack Query. History uses compressed sealed files beside the current snapshot. Search and backlinks are derived in memory and rebuilt on unlock. Schema, properties and template flags extend sealed metadata with serde defaults. No external provider or new UI framework.

**Implementation skills**: passui (`.agents/skills/passui/SKILL.md`), tanstack (installed skill).

## Build plan

1. History storage, commands, preview/compare/restore and settings, AC-1, AC-2, AC-7.
2. Search index, commands and search controls, AC-3, AC-7.
3. Reference insertion, backlinks and graph, AC-4, AC-7.
4. Folder schemas, property editing and views, AC-5, AC-7.
5. Templates and live embeds, AC-6, AC-7.

## Consequences

Local operation costs no hosting. Full snapshots are simpler to recover than delta chains but cost more disk; compression and retention bound automatic history. Named versions can grow without a bound by deliberate choice. Existing deleted snapshots are unrecoverable. Sync qualification, board/calendar views, secret fields and expanded drawing remain later work.

## Rationale

See [rationale.md](rationale.md).
