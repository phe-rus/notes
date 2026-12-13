# 0005. Organize Notables as one Bun and Turborepo monorepo with a fixed code structure

**Date**: 2026-12-05
**Status**: Accepted

**Owner refinement, 2026-12-13:** [Route and feature ownership](../../route-structure.md) supersedes the older placement of UI components in feature folders below. Features hold domain logic; reusable UI lives in components; page markup lives in routes. Consolidate overlapping workflows (for example tags into Search) as each bounded slice is migrated.

## Summary

Notables lives in one repository with four top level homes: `notes/` (the Tauri app, desktop and mobile), `www/` (the TanStack Start website on Cloudflare Workers), `packages/` (two shared libraries, `kernel` and `languages`), and `snapshot/` (all design files). This spec fixes every folder, the naming rules for TypeScript, TSX and Rust files, how PassUI is used, and how the six languages are stored. The aim is a tree where you can guess where a file lives and what it is called, and nothing exists "just for the sake of it". It replaces the layout block in spec 0001.

## Standard definition

### Canonical tree

Folders that hold nothing yet are not part of the tree. They appear when their first file does.

```
.
├── .github/workflows/
├── docs/                          specs, scope, domain.md
├── notes/                         the Tauri project (moved in as it is today)
│   ├── public/
│   ├── src/
│   │   ├── components/            app wide pieces: sidebar, header, tab bar, title bar (.tsx)
│   │   ├── features/              one folder per product area, see "Feature folders"
│   │   │   ├── ai/                ai.ts
│   │   │   ├── capture/           capture.ts capture-sheet.tsx recorder.ts
│   │   │   ├── databases/         database.ts board calendar gallery list table (.tsx)
│   │   │   ├── history/           history.ts history-list.tsx
│   │   │   ├── notebooks/         notebook.ts folder.ts notebook-list.tsx notebook-tree.tsx
│   │   │   ├── notes/             note.ts note-list.tsx note-menu.tsx note-preview.tsx
│   │   │   ├── publish/           publish.ts publish-sheet.tsx
│   │   │   ├── search/            search.ts search-bar.tsx search-results.tsx
│   │   │   ├── security/          security.ts lock-dialog.tsx
│   │   │   ├── settings/          appearance.tsx general.tsx language.tsx
│   │   │   └── sync/              sync.ts sync-status.tsx
│   │   ├── lib/                   bindings.ts (generated) platform.ts
│   │   ├── routes/
│   │   │   ├── books/             route index book.$id library search store (.tsx), URLs /books/…
│   │   │   ├── _notes/            route index folder.$id note.$id graph inbox search
│   │   │   │                      settings.$section tags trash (.tsx), pathless, URLs /folder/$id
│   │   │   ├── __root.tsx  unlock.tsx  welcome.tsx
│   │   ├── globals.css  router.tsx  routeTree.gen.ts  vite-env.d.ts
│   ├── src-tauri/
│   │   ├── capabilities/default.json
│   │   ├── gen/   icons/
│   │   ├── src/
│   │   │   ├── features/          ai capture folder history note notebook publish
│   │   │   │                      search security sync (.rs) and mod.rs
│   │   │   ├── commands.rs  device.rs  error.rs  lib.rs  main.rs  state.rs  storage.rs
│   │   ├── tests/                 damage.rs merge.rs security.rs sync.rs  fixtures/
│   │   └── Cargo.toml  Cargo.lock  build.rs  tauri.conf.json
│   └── index.html  package.json  tsconfig.json  tsconfig.node.json  vite.config.ts
├── www/                           TanStack Start on Cloudflare Workers
│   ├── migrations/  public/
│   ├── src/
│   │   ├── components/            header.tsx footer.tsx navigation.tsx
│   │   ├── features/
│   │   │   ├── account/           account.functions.ts account.server.ts
│   │   │   ├── author/            author.functions.ts author.server.ts
│   │   │   ├── books/             books.functions.ts books.server.ts
│   │   │   ├── narration/         narration.server.ts
│   │   │   └── sync/              sync.server.ts room.ts
│   │   ├── lib/                   auth.server.ts database.server.ts
│   │   ├── routes/
│   │   │   ├── api/               account.ts narration.ts publish.ts sync.ts
│   │   │   ├── author/            route index work.$id (.tsx)
│   │   │   ├── books/             route index book.$id chapter.$id library search store (.tsx)
│   │   │   ├── __root.tsx  index.tsx  download.tsx  legal.$page.tsx  sign-in.tsx
│   │   ├── globals.css  router.tsx  routeTree.gen.ts  server.ts
│   └── package.json  tsconfig.json  vite.config.ts  wrangler.jsonc
├── packages/
│   ├── kernel/                    everything notes and www both use
│   │   ├── src/
│   │   │   ├── components/        icon-button.tsx floating-surface.tsx (one component per file)
│   │   │   ├── features/
│   │   │   │   └── document/      the one editor, see "One editor": editor.tsx document.ts
│   │   │   │                      editor-theme.ts toolbar.tsx slash-plugin.tsx save-plugin.tsx
│   │   │   │                      blocks/ (image audio link-card ink table) index.ts (what the apps import)
│   │   │   ├── hooks/             use-scale.ts
│   │   │   ├── utils/             sheet.ts tag-hue.ts blobs.ts motion.ts
│   │   │   └── theme.css          the note fonts and page motion
│   │   └── package.json  tsconfig.json  tsdown.config.ts
│   └── languages/
│       ├── src/                   en.json sw.json zh-Hans.json fr.json hi.json de.json index.ts
│       └── package.json  tsconfig.json
├── snapshot/                      all design files (was snapshots/)
│   └── foundations/  notes/  www/  document/  books/  references/  README.md
└── .gitignore  AGENTS.md  PRODUCT.md  README.md  biome.json  bun.lock  bunfig.toml  package.json  turbo.json
```

### Structure rules

1. **Two apps, two libraries, nothing else.** `notes` and `www` are apps. `kernel` and `languages` are the only packages. A new package needs a new spec.
2. **Dependency direction.** `notes` and `www` may import `kernel` and `languages`. `kernel` may import `languages`. `languages` imports nothing. `notes` and `www` never import each other. This is enforced by `package.json`: a package that does not declare another as a dependency cannot resolve it in a Bun workspace, so `notes` and `www` never list each other.
3. **One editor.** Rich text and canvas are one thing. A note is one document of blocks. Each block is either in flow (stacked like a page) or free (placed at a position). Ink is a block type. `document/` has no `canvas/` folder, and pan and zoom (`viewport.ts`) and flow versus free (`layout.ts`) apply to every note. `kernel` holds it because `www` renders the same blocks read only inside chapters.
4. **`kernel` is consumed by subpath and built with tsdown** (`bun run --cwd packages/kernel build`, or `dev:kernel` to watch). Its `package.json` `exports` point at `dist/`: `./components/*`, `./utils/*`, `./document` (the one `features/document/index.ts`) and `./theme.css` (source CSS). There is no `kernel/src/index.ts`. No file reaches into another package's `src/`. (Changed 2026-12-05: it was source-only with no build step.)
5. **No `server/` folder in `www`.** It follows TanStack Start. Server functions live in `features/<area>/<area>.functions.ts` (what routes call) and `<area>.server.ts` (server only code). Endpoints the apps call from outside are server routes in `routes/api/`. `server.ts` is the Worker entry and exports the Durable Object in `features/sync/room.ts`. Migrations sit beside `wrangler.jsonc`.
6. **Routes.** `_notes` in the notes app is a pathless layout group, so URLs read `/folder/$id` and `/note/$id`. `books/` is a real path (`/books/…`), so its `index` and `search` never collide with the notes ones. A route with a single file is flat (`unlock.tsx`, not `unlock/index.tsx`). `routeTree.gen.ts` is generated and never edited.
7. **Feature folders.** `features/<area>/` holds one `<area>.ts` plus that area's screens. Each Rust feature has a TypeScript feature folder of the same area, so you can find both sides by name (`note.rs` and `features/notes/note.ts`, `folder.rs` and `features/notebooks/folder.ts`). Business logic never lives in `components/`.
8. **No junk drawers.** There is no `common/`, `helpers/` or `misc/` anywhere. `lib/` (apps) and `utils/` (kernel) hold small cross cutting files, one purpose per file, and `hooks/` holds React hooks. (Changed 2026-12-05: kernel is laid out as `components`, `hooks`, `utils`, `features`.)
9. **Tests.** There are no automated tests. We do not write unit, integration or component tests. A change is checked by running the real desktop app and using it, plus `biome check`, `tsc` and `cargo check`. Rust tests that already exist stay as they are. (Decided 2026-12-05; this replaces the earlier Vitest and Cargo test layout.)
10. **Design.** `snapshot/` holds mockups, boards and references. No product code imports from it.

### TypeScript and TSX rules

The shape of code inside a file (route files, components, logic files, server files, enums, classes, `env` access) is fixed in [docs/coding-style.md](../../coding-style.md). The rules below cover names, imports and styling.

- File names are kebab case. A component file exports one component with the same name in PascalCase (`note-list.tsx` exports `NoteList`).
- Named exports only. The one exception is `export const Route` in route files, because TanStack requires it. Biome's `noDefaultExport` is on, with an override for `routes/**`.
- A component is a plain `function` with `type Props` above it. No `React.FC`.
- Order inside a file: imports, constants, types, the component, private helpers. Biome sorts imports.
- Past about 150 lines, a component splits into sibling files in its feature folder.
- Every export gets a short JSDoc that says why it exists, not what it does. This is a review rule, because Biome cannot enforce it.
- Imports: `@/…` inside an app (defined per app in `tsconfig.json` `paths` and the Vite config), `@notables/kernel/…` and `@notables/languages` across packages, never `../` out of a package. Inside `kernel` and `languages`, relative imports are fine. PassUI is imported one component at a time: `@passui/react/<component>` and `@passui/icons/<name>`. No barrels, except the one `index.ts` that each exported `kernel` subfolder needs for its `exports` entry.
- **PassUI first.** If PassUI has the component (Dialog, Sheet, Drawer, Tab Bar, Sidebar, Item, Field, Empty, Segmented Control, Search Field, Toast, Context Menu, Locales and so on), we do not build one. A component is wrapped only when it needs app behavior, and the wrapper lives in `kernel/src/components`.
- **Markup.** Semantic tags (`nav`, `main`, `header`, `section`, `ul`, `li`) before `div`. Anything clickable is a PassUI `Button`, or a trigger with `render={<Link …/>}` for navigation. Text goes through PassUI `Text` and the type scale.
- **Styling.** Token utilities only (`bg-elevated`, `text-label`), never raw hex values or `text-sm`. State styling reads data attributes (`data-[state=open]:`), not class toggles from JavaScript. Logical utilities (`ps-`, `ms-`, `text-start`) so right to left languages can be added later at no cost. A style used in three or more places becomes a component, not a `cn()` constant.
- **No literal user facing strings in JSX.** Everything goes through `t("notes.empty.title")`.
- Components never call Tauri directly. They use the feature's `<area>.ts`, which holds the TanStack Query `queryOptions` and mutations over the generated `commands` from `@/lib/bindings`.

### Command types across the boundary

Types and command functions are generated from Rust with `tauri-specta` into `notes/src/lib/bindings.ts`, which is committed. This replaces the hand written typed client and round trip test of spec 0001. The export runs inside `run()` in `lib.rs`, in debug builds only. CI does not open a window: a `cargo test` writes `bindings.ts`, then `git diff --exit-code` fails on any change. `Cargo.lock` is committed, and only `tauri-specta` and `specta` get exact `=` pins in `Cargo.toml` (the library is on a release candidate line, which `bunfig.toml` `exact = true` does not cover). If the library blocks a Tauri release, the fallback is a hand written typed client in `lib/` and spec 0001's round trip test.

### Rust rules

- Crate `notables`, library `notables_lib`, Rust edition 2024. A module or crate is never named `core`, because it shadows Rust's own `core` crate.
- One feature per file in `src/features/`, registered in `features/mod.rs`. A file becomes a folder (`features/note/mod.rs`) only past about 500 lines. A feature file holds its types, plain `pub fn`s that know nothing about Tauri, and `#[cfg(test)] mod tests` at the bottom.
- Only the Tauri layer files import `tauri` or `tauri_build`: `commands.rs`, `state.rs`, `lib.rs`, `main.rs` and `build.rs`. A CI grep over `src/features/` and the other plain files enforces it. Integration tests in `tests/` import the library crate `notables_lib`, never the app.
- `commands.rs` is thin: one `#[tauri::command]` per action, named `<feature>_<verb>` (`note_create`), with no logic. The TypeScript side reads `commands.noteCreate()`. Per command permissions come from `build.rs` with `AppManifest::commands`.
- One `Error` enum (`thiserror`) and one `Result<T>` alias in `error.rs`. It serializes as `{ code, message }`. The UI matches on `code` and translates it. `message` is a developer only English string for logs and is never shown. It never contains paths or note text.
- `Cargo.toml` lints: `unsafe_code = "forbid"`, and clippy `unwrap_used` and `expect_used` set to deny outside tests. CI runs `cargo clippy -D warnings`.
- Names are plain snake_case. No `Manager`, `Helper` or `Util` suffixes, and no `utils` module. Rust never holds user facing text.

### Languages

- Six languages: **English (`en`, the default and source of truth), Swahili (`sw`), Simplified Chinese (`zh-Hans`), French (`fr`), Hindi (`hi`) and German (`de`)**. File names are BCP 47 language tags, the same codes `Intl` uses.
- Each file is one nested JSON tree with **camelCase, case sensitive keys**. Top level keys match the feature folders (`notes`, `notebooks`, `databases`, `capture`, `search`, `settings`, `books`, `author`, and so on).
  ```json
  { "sidebar": { "tabs": { "workspace": "Workspace", "recent": "Recent" } },
    "notes": { "empty": { "title": "No notes yet", "action": "New note" } } }
  ```
- **Lists are keyed objects, not arrays**, so the order lives in code and a reorder cannot misalign labels.
- Placeholders are `{camelCase}`. Plurals use `Intl.PluralRules`.
- `t()` is typed from the shape of `en.json`, so a wrong path is a compile error.
- Each language file is typed against the shape of `en.json`, so a missing or extra key is a compile error. Placeholders are checked in review. There is no translation test.
- The theme font stack must cover Devanagari and CJK. The language picker is PassUI `Locales`.

### Tooling that enforces it

- `biome.json` at the root: tabs, organized imports, `noDefaultExport` (override for `routes/**`), generated files ignored (`routeTree.gen.ts`, `bindings.ts`, `gen/`, `dist`, `.output`).
- `turbo.json` covers TypeScript tasks only: `build`, `dev`, `typecheck`, `lint`, `test`. Outputs are `dist/**` and `.output/**`, and `dev` is persistent and not cached. Cargo is not a Turborepo task. `package.json` has `workspaces: ["notes", "www", "packages/*"]`.
- CI: `biome check`, `turbo typecheck`, `cargo clippy -D warnings` and `cargo check` run directly from `notes/src-tauri` (there is no Cargo workspace), the `tauri` import grep, and the bindings diff check.

### Build and runtime decisions

- **Tauri from `notes/`.** `notes/package.json` has `"tauri": "tauri"`, and Turborepo runs `dev` and `build` with `notes/` as the working directory, so `frontendDist` (`../dist`) and `beforeDevCommand` resolve. Dev port 1420 with `strictPort`.
- **`kernel` dependencies.** React, PassUI and Tailwind are `peerDependencies` of `kernel` and real dependencies of each app. Lexical stays inside `kernel/document` for text blocks, and its pin (spec 0001) moves to `kernel/package.json`.
- **Tailwind.** Each app's `globals.css` has `@import "@notables/kernel/theme.css"` and an `@source` line for `packages/kernel/src`, otherwise kernel's classes are never generated.
- **Languages at runtime.** `t()`, the provider and the types live in `@notables/languages`. The app bundles all six files and picks the locale from `navigator.language`, then saves the choice in the notebook settings. The site picks it from a cookie, then `Accept-Language`. The fallback is `en`. Plural keys use the `Intl.PluralRules` category names (`one`, `other`).
- **`www` backend.** Cloudflare D1 for books and accounts (`migrations/` holds D1 SQL files, and the Durable Object migration lives in `wrangler.jsonc`). PassID is the account, with no second auth library. The app calls `routes/api` with bearer tokens, not cookies, because the Tauri web view has no stable origin.
- **Mobile.** `notes/src-tauri/gen/` is committed, so manual signing and manifest edits are not lost.

**Replaces**: the single app layout in spec 0001 (`src/` and `src-tauri/` at the repo root, `core/`, `commands/` folders, `features/`, `editor/`, `canvas/` and `lib/core/` under `src/`).

**Cross check** (same model, 2026-12-05): found a route collision between the two pathless groups in the notes app (fixed: `books/` is a real path), a few contradictions (fixed in the rules above), and open build details (decided above or listed in Follow up).

**Rollout**: one move commit after your pending changes are committed: move the project into `notes/`, rename `snapshots/` to `snapshot/`, remove the prototype code. New files follow this spec from then on.

**Exceptions**: generated files (`routeTree.gen.ts`, `bindings.ts`, `gen/`) are exempt from the style rules.

## Decision

**Chosen option**: Option 1: a Bun and Turborepo monorepo with two apps and two packages, and one fixed code structure.

Adopt the tree, structure rules and coding rules above. This spec owns the repository layout. Spec 0001 keeps the stack decisions and points here for layout.

**Implementation skills**: `passui` (`.claude/skills/passui/`) · `tanstack-start` · `frameworks-on-cloudflare`

## Consequences

**Positive**:
- Every file has one predictable home, and the Rust and TypeScript sides mirror each other by feature.
- Rich text and canvas are one engine, so there is no second editor to keep in step.
- Generated command types remove the drift risk that spec 0001 accepted.
- The language check makes a missing translation a build failure, not a blank label.

**Negative / tradeoffs**:
- `tauri-specta` is a young dependency. If it lags a Tauri release, we wait or fall back to hand written types.
- A monorepo adds Turborepo and workspace setup. Running Tauri from a subfolder with Bun needs a short test before the move (see Follow-up).
- Six languages from the start means every new string is six translations, and Hindi and Chinese need fonts that cover them.
- `kernel` carries the editor, so changing it affects both apps.

**Neutral**:
- The prototype sidebar, hooks, utils, `types.ts` and artifact code are removed in the move.
- Right to left support (Arabic) is not in v1. The logical utility rule keeps it cheap later.

## Follow-up

- [ ] Commit your roughly 20 pending changes first, then do the move as one commit.
- [ ] Test that `tauri dev` and `tauri build` work from `notes/` under the Bun workspace and Turborepo, before moving everything.
- [ ] Confirm the `tauri-specta` version that supports your Tauri 2 version, and pin it.
- [ ] Update spec 0001: the layout block, the "Types across the boundary" row and the "two code areas" sentence now point here (done in this run).
- [ ] Fix the existing mismatches during the move: bundle identifier (`notables.pherus.org` versus `org.pherus.notables`), window title and size, the null CSP, crate name and edition, `greet` and `tauri-plugin-fs`, and the stray `tauri/*` alias in `tsconfig.json`.
- [ ] Spec 0004 and the scope mention old paths. Run `/sync` after the move.
- [ ] Decide whether "googleos" means ChromeOS. ChromeOS would run the Android or Linux build, and does not change this layout.
- [ ] Confirm the AI scope (translation, narration voices, voice note transcription). It decides what `ai.rs` and `narration` contain.
- [ ] Add the Biome config and the CI greps when the move lands, with the exact `tauri` import regex.
- [ ] Pin tool versions at the move (Bun, Turborepo, Biome, TypeScript, Vite, React, TanStack Start, the Cloudflare Vite plugin, wrangler, the Rust toolchain) and choose the CI operating system matrix and Linux packages.
- [ ] Write `wrangler.jsonc` (name, compatibility date, `nodejs_compat`, `main` as `src/server.ts`, the D1 and Durable Object bindings), the secrets and `.dev.vars` handling, and the `cf-typegen` file.
- [ ] Choose the narration voice provider and the runtime validation for `kernel/api.ts` (for example zod).
- [ ] Check that `library` and `store` in `notes/routes/books` and `www/routes/books` are the same screens, mounted from `kernel/books`, and not copies.
- [ ] Move with `git mv` to keep history, and fix `tsconfig.node.json` references.
- [ ] Decide the `snapshot/` rules for large design binaries (Git LFS or not) and whether `CLAUDE.md` pointers sit beside `AGENTS.md`.

## Rationale

Reasoning and options: see [rationale.md](rationale.md).
