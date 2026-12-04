# 0005 Rationale: repository and code structure

## Context

Notables is one product with two kinds of runtime. The app (Tauri 2, with `src` and `src-tauri`) targets desktop, mobile, tablets and ChromeOS. The website (TanStack Start on Cloudflare Workers) is the public reader, marketing site and author console. Both show the same books and the same document blocks, and both need the same translations and the same cloud API types.

Spec 0001 chose one app with exactly two code areas and no workspaces. That was right when only the app existed. Once the website, shared screens and six languages arrived, the single layout had nowhere to put them, and several drafts of a new layout were rejected for having too many folders, unclear names, and grouping that made no sense. You asked for a clean, minimal tree where every name is researched, and for rich text and canvas to be one thing.

If we do not decide now, the move into a monorepo happens file by file with names invented on the spot, and the Rust and TypeScript sides drift apart.

## Options considered

### Option 1: Monorepo, two apps and two packages (`notes`, `www`, `kernel`, `languages`)

The existing Tauri project moves into `notes/`. The site is `www/`. Shared code is two packages. Design files go in `snapshot/`.

**Pros**:
- Matches the products: two runtimes, one set of shared things.
- Only two packages, so little ceremony.
- `kernel` lets the website render the same document blocks as the app.

**Cons**:
- Needs Turborepo and workspace setup, and a test that Tauri runs from a subfolder.
- `kernel` grows by being the home of everything shared.

### Option 2: Keep one app, add the website as a separate repository

**Pros**:
- No move, no workspace tooling.

**Cons**:
- The website and the app would copy the document blocks, the cloud API types and the translations, or publish packages between repositories.
- Two repositories to keep in step for one product.

### Option 3: Monorepo with many small packages (`api`, `ui`, `reader`, `editor`, `canvas`, and several Rust crates)

**Pros**:
- Strong boundaries between parts.

**Cons**:
- This is the many folders for the sake of it that you rejected.
- A separate `canvas` package would split rich text and canvas, which must be one thing.
- Several Rust crates cost build time and ceremony for a one person codebase.

## Rationale

Option 1 is the smallest layout that fits the real shape of the product. The website and the app share exactly three things: document blocks and book screens (`kernel`), the cloud API types (`kernel/api.ts`, one file because it has no reason to be a package), and the translations (`languages`). Everything else stays inside its own app. That gives two packages and no more, which is what you described.

Putting the editor in `kernel/document` follows from one rule you set: canvas and rich text are one thing. A single document of blocks, each in flow or free, means the website reader can render a published chapter with the same blocks the app edits. Splitting a canvas package would have created two engines and a boundary through the middle of every note.

For the website, following TanStack Start's own conventions (`*.functions.ts`, `*.server.ts`, server routes in `routes/api`, a custom `server.ts` only to export the Durable Object) means no invented `server/` layer. Anyone who knows the framework finds things where they expect.

On the Rust side, one crate with one flat file per feature is enough for now. A `features/` folder keeps the mirror with the TypeScript features obvious. Splitting into crates can wait until a real build time or reuse problem appears, and the rule that only three files import `tauri` keeps that door open.

Generated command types (`tauri-specta`) go against the caution in spec 0001, which called the library a release candidate. You decided to generate them. The reason holds: with a monorepo and two languages of code that must agree, hand written types are the more likely source of bugs. The risk is a lagging dependency, so the version is pinned exactly and a hand written client is the documented fallback.

Six languages at the start (English, Swahili, Simplified Chinese, French, Hindi, German) is a product choice. A nested, camelCase, case sensitive JSON tree per language, checked key by key against English, makes a missing or misspelled key a build failure and shows which feature a string belongs to.
