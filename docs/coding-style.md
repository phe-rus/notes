# Coding style: TypeScript and TSX

**Status**: Accepted · **Date**: 2026-12-05 · **Owner spec**: [0005](specs/0005-repo-and-code-structure/index.md) (layout and file names live there, the shape of code inside a file lives here)

**Owner refinement, 2026-12-13:** [Route and feature ownership](route-structure.md) tightens the boundaries: features hold domain logic; reusable UI belongs in components; page markup belongs in routes. Migrate by responsibility, consolidating duplicate workflows rather than only moving files.

Every file kind has one fixed shape, so you can open any file and know where things are. There are four kinds, each with its own rules:

| Kind | Where | Holds |
| --- | --- | --- |
| Route file | `routes/**/*.tsx` | `Route` and `RouteComponent`, nothing else |
| Component file | `components/`, `kernel` | one reusable UI piece, plus its private helpers |
| Logic file | `features/<area>/<area>.ts`, `lib/*.ts` | functions, types, constants, query options |
| Server file | `*.functions.ts`, `*.server.ts`, `server.ts`, `start.ts` | server functions, server only code, entries |

## The rule for every file

Top to bottom, always this order. A section that is empty is left out.

1. **Imports** (Biome sorts them).
2. **Constants** and **const objects** (the replacement for enums).
3. **Types**.
4. **The public thing** the file exists for (one function, one component, one class).
5. **Private helpers**, in the order the public thing calls them.

The reader meets the entry point first and the details after it, like `restoreIpAddresses` above `backtrack` in a well written class. A file that needs two public things is two files.

---

## 1. Route files

A page route contains exactly **two names**: `Route` and the route component. Nothing lives outside them: no types, no constants, no helpers, no extra components. Remove obsolete routes and update their callers directly; do not retain compatibility wrapper files.

- Every route component is called **`RouteComponent`**.
- The root route (`__root.tsx`) is the only exception, and it is called **`RootComponent`**.
- `Route` is the only export. `RouteComponent` is a plain `function` under it.

### The component is real tags, not a passed component

A route is the page. Its `RouteComponent` returns the actual markup of the page: the tags, the PassUI pieces and the components it composes. It never just hands the page to another component.

```tsx
// No: the route is an empty shell and the page hides in a component.
export const Route = createFileRoute("/_notes/note/$id")({ component: NotePage });
```

```tsx
// Yes: the page is readable right here.
import { createFileRoute } from "@tanstack/react-router";
import { NoteBody } from "@/components/notes/note-body";
import { NoteHeader } from "@/components/notes/note-header";
import { noteQueryOptions } from "@/features/notes/note";

export const Route = createFileRoute("/_notes/note/$id")({
	loader: ({ context, params }) =>
		context.queryClient.ensureQueryData(noteQueryOptions(params.id)),
	component: RouteComponent,
});

function RouteComponent() {
	const note = Route.useLoaderData();

	return (
		<main>
			<NoteHeader note={note} />
			<NoteBody note={note} />
		</main>
	);
}
```

**Components are pieces, never whole routes.** `NoteHeader` and `NoteBody` are reusable parts of a page. A component that is a full page, with its own data loading and layout, is a route in the wrong folder. A feature folder holds domain logic, queries, mutations, schemas and state. The route assembles components and owns the page's tags.

### TanStack does the work, so there is no `useState` or `useEffect`

Route files do not import `useState`, `useEffect`, `useReducer` or `useMemo`. TanStack has a place for each need:

| You need | Use |
| --- | --- |
| Data for the page | `loader` plus `Route.useLoaderData()`, or `useSuspenseQuery(<area>QueryOptions)` |
| A change that hits the backend | `useMutation` from the feature's `<area>.ts` |
| State that should survive a reload or a shared link (tab, sort, filter, open panel) | `validateSearch` plus `Route.useSearch()` and `navigate({ search })` |
| The id in the URL | `Route.useParams()` |
| Shared data from a parent route | `context` from `beforeLoad`, read with `Route.useRouteContext()` |
| A redirect or a guard | `beforeLoad` with `throw redirect(...)` |
| Moving around | `Link`, `useNavigate`, `useBlocker` for unsaved changes |
| Loading and error screens | `pendingComponent` and `errorComponent` on the route |
| Title and meta | `head` |
| Open or closed, selected, focused | PassUI. Its Zag state machines own it. |

In components outside `routes/`, `useState` and `useEffect` are the last resort, not the first. Before reaching for `useEffect`, check that the work is not a loader, a query, an event handler or a derived value. A `useEffect` that stays gets a one line comment saying what outside system it syncs with.

### Order inside a route file

```tsx
import …;

export const Route = createFileRoute("/_notes/folder/$id")({
	validateSearch: folderSearchSchema,   // schema comes from the feature, never defined here
	beforeLoad: …,
	loader: …,
	head: …,
	pendingComponent: …,
	errorComponent: …,
	component: RouteComponent,            // always last
});

function RouteComponent() {
	// 1. route hooks: Route.useParams, useSearch, useLoaderData
	// 2. data hooks: useSuspenseQuery, useMutation
	// 3. handlers: const onCreate = () => …
	// 4. return the tags
}
```

Option order in `Route` follows the order TanStack runs them (`validateSearch`, `beforeLoad`, `loader`, `head`, boundaries, `component`), which is also the order TypeScript needs to infer types.

### Server routes

A file in `www/src/routes/api/` is still `Route` and `RouteComponent`-free. It has `Route` only, with `server: { handlers: { GET, POST } }`, and each handler is one line that calls a function in `features/<area>/<area>.server.ts`. A handler never holds logic.

---

## 2. Component files

- One component per file, `type Props` directly above it, a plain `function`, named export (see spec 0005). No `React.FC`.
- Props are a type, never an interface. Destructure in the parameter list.
- Order: imports, constants, `type Props`, the component, private helpers and small private sub components below it.
- Inside the component: hooks first, then derived values, then handlers, then the `return`. No hook after an early `return`.
- Handlers are named `on<Event>` (`onCreate`). Props that receive handlers are named the same (`onSelect`).
- A component receives data and callbacks. It never imports `invoke`, `fetch` or Tauri. It uses the feature's `<area>.ts`.
- `components/` is for reusable UI pieces. Group domain-specific pieces under `components/<area>/` when useful. One-off page markup stays in its route; feature folders hold logic, not TSX screens.

```tsx
import { cn } from "@passui/react/cn";
import type { Note } from "@/features/notes/note";

const PREVIEW_LENGTH = 140;

type Props = { note: Note; onOpen: (id: string) => void };

/** One row of the note list, so the list and search results look the same. */
export function NoteRow({ note, onOpen }: Props) {
	const preview = shorten(note.text);

	return (
		<li>
			<button type="button" onClick={() => onOpen(note.id)}>
				{preview}
			</button>
		</li>
	);
}

function shorten(text: string) {
	return text.length > PREVIEW_LENGTH ? `${text.slice(0, PREVIEW_LENGTH)}…` : text;
}
```

---

## 3. Logic files (`.ts`)

### Functions

- Named things are `function` declarations, so they hoist and read top down. Arrow functions are for inline callbacks only (`.map`, `onSuccess`, handlers inside a component).
- Names are verbs: `createNote`, `moveFolder`, `isLocked`. Booleans start with `is`, `has`, `can` or `should`.
- One job each. Past about 30 lines, split, and keep the helpers under the public function in call order.
- More than two parameters become one object parameter with a named type.
- Guard with an early `return` or `throw` first. The happy path is not nested.
- Return a value or throw. Do not return `null` to mean "failed".

### Types

- `type` for shapes, unions and everything derived. `interface` only for a class contract, or to merge into a library type (`declare module "@tanstack/react-router" { interface Register … }`).
- PascalCase, no `I` prefix, no `Type` suffix. A component's own props type is called `Props`.
- Types sit under the constants and above the code, in the file that owns them. Shared types live in the feature's `<area>.ts` and are imported by name.
- Types that cross the Rust boundary come from the generated `@/lib/bindings`. We never rewrite them by hand.
- Data from outside the app (the cloud API, a server function input) gets a **zod schema first**, and the type is derived: `type Book = z.infer<typeof bookSchema>`. The schema and its type sit next to each other.
- No `any`. Use `unknown` and narrow. `as` casts are a last resort and carry a comment.
- `import type` for type only imports.

### Constants and objects

- A true module constant is `SCREAMING_SNAKE_CASE`: `const PREVIEW_LENGTH = 140`. A name with no magic number inside it is clearer than the number.
- A constant object, a config or a lookup table is `camelCase`, with `as const` or `satisfies` so its keys and values keep their literal types.
- `const` by default, never `let` unless the value really changes. No `var`.
- Query keys and query options are built by functions in the feature file, so a key is written once:

```ts
export const noteKeys = {
	all: ["notes"] as const,
	one: (id: string) => ["notes", id] as const,
};

export function noteQueryOptions(id: string) {
	return queryOptions({
		queryKey: noteKeys.one(id),
		queryFn: () => commands.noteGet(id),
	});
}
```

### Enums

We do not use the TypeScript `enum` keyword (it emits runtime code and is not erasable). A fixed set of values is a **const object with a union type of the same name**:

```ts
export const NoteKind = {
	text: "text",
	list: "list",
	database: "database",
} as const;
export type NoteKind = (typeof NoteKind)[keyof typeof NoteKind];
```

The object gives `NoteKind.text` for code and the type gives the union for signatures. When the values arrive from outside, use `z.enum([...])` and derive the type. A set of values that already exists in the generated Rust bindings is imported, not redeclared.

### Classes

Rare. A class is for something that holds state **and** is required to be a class, or is genuinely a small stateful object. In this codebase that means:

- the Durable Object in `www/src/features/sync/room.ts`,
- custom error types.

Everything else is functions and plain objects. Inside a class, the order matches the Java shape: `static` members, fields, `constructor`, public methods, then `private` methods under them. Fields are `readonly` unless they change, and members are `private` unless a caller needs them. No `Manager`, `Helper`, `Util` or `Service` in a name.

### Barrels, defaults, comments

- Named exports only, no `export default` (route files export `Route`, which is named). No barrels (see spec 0005 for the one allowed kind).
- Every export gets a one line JSDoc that says **why it exists**. Comments inside code explain a reason, never the next line.

---

## 4. Server files (`www`)

### Where code goes

| File | Holds | Rule |
| --- | --- | --- |
| `server.ts` | The Worker entry. Hands requests to TanStack Start and exports the Durable Object class. | Nothing else. No logic. |
| `start.ts` | `createStart`: global request and function middleware, and the serialization setup. | Middleware only. It wires, it does not decide. |
| `features/<area>/<area>.functions.ts` | `createServerFn` definitions: the thing routes and components call. | One `createServerFn` per export, input validated, body only calls `.server.ts` code. |
| `features/<area>/<area>.server.ts` | Server only logic: database queries, calls to other services. | Never imported from client code. TanStack import protection fails the build if it is. |
| `routes/api/*.ts` | Server routes for callers outside the app (the desktop app). | `Route` only, handlers are one line each. |

A server function looks like this:

```ts
export const getBook = createServerFn({ method: "GET" })
	.inputValidator(bookIdSchema)
	.handler(({ data }) => findBook(data.id));
```

(The method is `inputValidator` on current TanStack Start. Older versions call it `validator`. Check the installed version.)

Validate every input with zod in `.inputValidator`. Do not trust the type of anything that comes off the wire.

### The Cloudflare `env` is never imported directly

Bindings (D1, Durable Objects, secrets) are read in **one file**, `www/src/lib/env.server.ts`, and nowhere else:

```ts
import { env } from "cloudflare:workers";

/** The one place we read Cloudflare bindings, so code never depends on where they come from. */
export function getEnv() {
	return env;
}
```

- No other file imports `env` or anything else from `cloudflare:workers`, except the Durable Object class in `room.ts` (it must extend `DurableObject`) and the entry in `server.ts`.
- Everything else asks the wrapper: `getDatabase()` in `database.server.ts` calls `getEnv().DB`, and `auth.server.ts` reads secrets through the same function. Feature code gets a database or a secret, never the raw `env`.
- Never `process.env`, and never `import.meta.env` for a secret. The type of `Env` is generated by `wrangler types`, so a wrong binding name is a compile error.
- Route loaders run on the client too, so a loader never touches `env`. It calls a server function.
- Enforced by Biome `noRestrictedImports` for `cloudflare:workers`, with an override for `env.server.ts`, `room.ts` and `server.ts`.

---

## What a reviewer checks

1. A route file has `Route` and `RouteComponent` and nothing else (`RootComponent` for the root).
2. `RouteComponent` returns tags, not one wrapped page component.
3. No `useState` or `useEffect` in a route file, and none in a component that a loader, a query, search params or PassUI could replace.
4. Every file follows imports, constants, types, public thing, private helpers.
5. No `enum`, no `any`, no `export default` outside what the framework requires.
6. Server code is in `*.server.ts`, inputs are validated, and `cloudflare:workers` is imported only by the allowed files.
7. Every export has a JSDoc that says why.

---

## 5. PassUI and the design

The boards in `snapshots/` are the source of truth for how a screen looks, and `snapshots/desktop/note-editor.tsx` shows how they are built from PassUI. Before building a screen, open its board and its PassUI reference, and build that, not a variation.

- **Use the PassUI part, with its own props.** Rows in a rail are `Sidebar` > `SidebarGroup` > `SidebarMenu` > `SidebarMenuItem` > `SidebarMenuButton` (`icon`, `badge`, `isActive`, `render`). A page heading is `Layout` with `Layout.Heading`. Empty, search and error states are `Empty`. Lists of rows are `ItemGroup` and `Item`. Shortcuts are `Kbd` and `KbdGroup`.
- **All text is `Text`.** Pick the size, tone and weight from the scale (`size="footnote" tone="secondary"`) and the element with `as`. No `text-sm`, `text-headline`, or bare `h1`/`p` with sizing classes.
- **Every clickable thing is a PassUI `Button`**, or a part with `render` that becomes your link or button. Icon only actions are `IconButton` (`components/icon-button.tsx`): a ghost `Button size="icon-sm"` with a `Tooltip`.
- **The boards are a reference for structure, not for colour or type.** The wireframe palette (its cream greys, hex values, font stacks) is not copied. PassUI has its own colours, themes and type scale, and we use them as they are. No `@theme` overrides, no matching a hex from a board. The one stylesheet exception is the transparent desktop window, scoped to `html[data-desktop]`. We add no fonts, colours, themes or type of our own: PassUI has all of it.
- **Surfaces are PassUI's own.** The window is `bg-background` (the dimmer ground) and a page card is `bg-surface` with a fine `glass-rim` edge (the lighter inset).pherus.org background, which follows the accent) and a page card is `bg-surface squircle` with a 0.5px glass-rim edge. Do not pick other surfaces, borders or radii to match a board.
- **No hand-built look-alikes.** If a class string repeats for a row, button or heading, the PassUI part or a wrapper in `components/` is missing, so use or add it.
- **Do not invent what the board does not show.** No extra navigation, tabs or buttons. If the board has a control that cannot work yet, build it when it can.
