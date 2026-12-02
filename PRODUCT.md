# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
An individual keeping a personal knowledge base: capturing notes, tracking books they read, and managing budgets in one private notebook. Single-user; they return to it repeatedly through the day and revisit recent notes.

## Product Purpose
Notables ("your digital notebook") is a personal notes app. It keeps a person's notes, books, and budgets in one place and lets them find and resume recent work quickly. Success is that capturing and retrieving a note takes no friction and the notebook feels like theirs.

## Positioning
Notes are typed "artifacts" (All notes, Books, Notes, Budgets), each kind with structure suited to it rather than one generic text blob. Notes are stored locally on the device, and any note can optionally be published to a public page.

## Operating Context
Runs as a Tauri desktop app (default window 800x600) rendering a React web UI, with a mobile build planned that shares the same web UI. Navigation is a left sidebar: artifact kinds with counts, a "Recent accessed" list, and Settings, About, and account entries in the footer. Public publications live under a separate unauthenticated `/pub` route.

## Capabilities and Constraints
- Stack in place: React 19, TanStack Router and Query, Tailwind 4, `@passui/react` component library, Tauri 2 (fs and opener plugins), Bun, Vite.
- Local filesystem storage through Tauri; no backend is established.
- Routes: `/_notes` (sidebar shell) and `/_public/pub` (public view). Both are currently placeholders.
- Sidebar data (counts, recent items, "example user") is placeholder, not real content.
- Undecided: note editor format, how Books and Budgets differ in structure, publishing mechanism and hosting, sync, accounts.

## Brand Commitments
Name: Notables (tagline "your digital notebook"; bundle id `notables.pherus.org`). No other voice or identity commitments confirmed.

## Evidence on Hand
No real notes, user data, testimonials, or screenshots exist. Do not fabricate counts, users, or published examples beyond clearly marked placeholders.

## Product Principles
- A note is a typed artifact, not a blob; each kind earns its own structure.
- Local and private by default; publishing is a deliberate, per-note act.
- Getting back to recent work should take one action.
- The same product runs on desktop and mobile; one web UI, adapted by size.
