# Route and feature ownership

Owner direction, 2026-12-13. This tightens the older structure rules: organise
by responsibility, not by making a page and a feature component for each label.

| Kind | Owns | Home |
| --- | --- | --- |
| Route | URL, loader/guard, page orchestration and actual page markup | `routes/` |
| Feature | Schemas, queries, mutations, persistence, domain rules and shared state | `features/<domain>/<domain>.ts` |
| Component | A reusable UI piece receiving data and callbacks | `components/`, grouped by domain when useful |
| Editor | The shared document engine; app components adapt it to the current item | `packages/kernel` and app editor components |

Route files contain only `Route` and `RouteComponent` (root: `RootComponent`).
A route must not delegate its entire page to `SomePage`. Feature folders are not a home for page components.
An input, card, result highlight or editor is a reusable piece; an entire Search
screen with its own navigation and filters is a route in the wrong directory.

## Notebook destinations

Implemented notebook destinations:

```text
/             index.tsx     Home: navigation and the notebook collection
/$id          $id.tsx       The selected item: collection or editor by artifact kind
/search       search.tsx    Word search, tag discovery and filtering
/trash        trash.tsx     Deleted items, restore and permanent erase
/settings/...              Settings destinations
```

Home and All notes share one collection model; `/all` should not own a duplicate
page. A folder and a note already share artifact identity. `/$id` resolves the
item: a folder shows its contents; a note mounts the shared editor. The editor
does not need a destination of its own. Obsolete route files are deleted and
application links point directly to these destinations, without redirect wrappers.

Tags describe how Search is narrowed. They are URL state, alongside query,
folder, kind, date and order, rather than independent page implementations.
Trash has its own lifecycle: deletion batches, retention, restore and erase.
It is a separate feature and destination, using the common item presentation.

Views such as gallery, database table/board, outline, history and publishing
controls belong to the current item or its editor. A distinct view or action
does not automatically justify another route. Actual independent workflows,
including book reading and calendar, are reviewed on their own merits.

## Bounded migration

1. Welcome: markup in the route; setup logic and shared presentation separate.
2. Search and Tags: one route and logic-only Search feature; old tag routes removed.
3. Home and item selection: unify duplicate collection routes and folder/note
   selection. Update links, breadcrumbs, selection, recents and page motion
   together, preserving the lock/reveal gates and save lifecycle.
4. Trash: own feature module; shared row/action components; markup in its route.
5. Remaining destinations: evaluate each before moving it. Keep only real page
   boundaries; consolidate views and actions into their owning workflow.

Each slice is verified and reported before starting the next. Current progress
and verification limits are recorded in `progress.md`.

Welcome, Search/Tags, Home/item/editor and Trash ownership are implemented.
Mind-map components now live in `components/mind-maps`, with queries, filters
and explicit creation in `features/mind-maps`. A folder is not a mind map until
the user chooses Create mind map; that choice persists in folder metadata.
Other existing destinations and feature components still require a separate review.

Collections, Search and Trash share one persisted mobile List/Gallery setting;
desktop collections always use Gallery. Editor page width is one global preference,
defaulting to Narrow, rather than a property of an individual note. Page titles
belong in the header; editable note content keeps its first line.
