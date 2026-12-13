# Books reader and source plan

Date: 2026-12-13. Status: owner approved implementation and confirmed the original design is restored. Preserve that accepted design exactly while integrating functionality; the owner has now authorized committing the restoration and working consumer integration. Resume from [the current handoff](../../books-current-handoff.md), which supersedes historical implementation-status descriptions below.

## Owner decisions

- Mobile book cover grids must have exactly three columns. The owner explicitly requested responsive Library controls/cards and matching dialog/window backgrounds and corner clipping on 2026-12-14. Preserve those repairs when resuming.
- The original Books design is accepted. The replacement interface was rejected; the owner confirmed “yes its restored” after restoration from0d58e38. Keep its cards, serif headings, shelves, sidebar, book page and reader design. Integrate data/behaviour through those screens, not a new layout.
- One Notables app and design system, with different uses. Books follows the Apple Books reading model. Notes is the writing/organising side, with Royal Road inspired serial/chapter features. This is not an instruction to integrate Royal Road's service.
- Books is for discovering, importing, reading, resuming, saving/liking, commenting and reporting. Publishing and public distribution happen on www, never through the app's Books screens.
- A reader's library entry is not a notebook folder or a collection of editable notes. Imported and external books must not appear in the Notebook tree, note search, recents or readable mirror. Sharing editor/rendering code does not mean sharing the content model.
- An authored manuscript can be previewed in the same reader through an explicit read-only preview adapter. Existing Notes manuscripts remain intact. Previewing a manuscript does not create a public publication or enable public comments/sharing.
- The eventual Notables www catalogue is the built-in default source. User-added sources are additive: many can coexist, and none replaces the default or another source. Local file import remains available independently.
- Reading is allowed through the source's valid access path. Sharing/export follows explicit source permissions. Mere availability, user assertions, a checkbox, or an API's unverified claims are insufficient permission. There is no app publishing action, even if a licence allows republication elsewhere.
- Complete mobile, tablet/intermediate widths and desktop as one Books workstream, rather than treating a desktop screen as a finished Books feature.

These decisions supersede the conflicting portions of the original spec: its universal book-is-a-folder model, import-to-chapter-notes model, unconditional imported-book export, and in-app publishing controls. Existing writer functionality is not deleted as a side effect.

## What exists and what does not

| Area | Current evidence | Work needed |
| --- | --- | --- |
| App shell | Shared WindowFrame and header; Books desktop sidebar | Same app navigation at every width; mobile Books destinations currently disappear with the sidebar |
| Library | Selects book-marked folders from artifacts; local shelves and covers | Independent publication/edition/library records, collections and source identity; Import/Add source actions instead of a reader-facing New book authoring flow |
| Reader | Flip/scroll renderer, reader look, chapter navigation, sealed reading-state records | Format-aware documents, stable reading locators, bookmarks/highlights, in-book search, real imported books and robust return/resume |
| Manuscripts | Editable metadata, chapter tree, original-work export, preview | Keep writing tools on Notes side; expose only an explicit preview in Books; no client publication controls |
| Sources | Store route is placeholder; www has only landing/root routes | Configurable multi-source discovery, Notables contract, OPDS/custom adapters and supported acquisition paths |
| Imports | Imported/source metadata fields exist; no native book-import command/parser | Transactional import, original retention, format/size limits, validation, cancellation and failure cleanup |
| Social | Book Saved state is local; chapter comments/likes use localStorage | Authenticated, source-scoped public social API; distinguish private annotations from comments and local Saved from public likes; reports/moderation |
| Sharing/rights | Share constructs /b/<local-id> and claims anyone can open it; export core checks chapter membership/sensitivity, not a licence | Canonical source URLs, evidence-based permissions in native commands and UI; never fabricate a public URL for local content |
| Listening/advanced formats | Listen is disabled; old plan includes voice, PDF, manga and periodicals | Explicit supported-format matrix and separate engine/layout qualification; do not present disabled/placeholder features as complete |

Native review of the current empty Books Home, Library and Store at360/560/800/1200px found no horizontal overflow. At360/560px there are no visible Books destination links; at800/1200px the sidebar links appear. Empty-state geometry does not qualify real covers, long titles, imported documents or touch gestures.

## Data and source boundary

Introduce a sealed Books domain within the existing app storage, rather than a second app/window or public plaintext library:

- LibraryEntry: local identity, origin (import, catalogue acquisition, manuscript preview), publication/edition identifiers, title/author/cover, collections and acquisition/download state.
- BookDocument: original sealed file, format-specific reading order/resources, stable locators, parser version and integrity hashes. Imported files are not converted into editable notebook artifacts by default.
- BookSource: stable source ID, adapter/protocol, endpoint, display name, enabled state, authentication reference and capabilities. Credentials stay in the OS credential store. Removing/disabling a source does not silently delete an acquired book or erase its provenance.
- BookLicence/Grant: evidence and effective capabilities, separate from a provider's discovery metadata. Keep asserted, reviewed and verified states distinguishable.
- ReadingState/Annotations: device reading locator, bookmarks/highlights and private notes, sealed and independent of public comments. Preserve current state when migrating identifiers.
- PublicationSocial: source/publication/chapter IDs and authenticated server state. Never post to a made-up endpoint or substitute localStorage comments for published responses.

Identify records by source plus remote publication/edition ID, not title. Preserve provenance when presenting duplicate editions across sources. Preview links to existing authored manuscripts explicitly; it does not pull every notebook folder into Library. Migrate existing saved book entries/positions without discarding the manuscript or original IDs.

The default Notables endpoint is not invented: www currently has no Books API. Define its catalogue/read/social/report contract and integrate against that contract. Until the service is available, show its real connection state. External sources can still work independently.

Use OPDS2 for compatible catalogue sources and explicit adapters for other supported JSON APIs, including Internet Archive. An arbitrary URL is not automatically a usable catalogue: validate its protocol/schema and show what it supports. Several endpoints/accounts may coexist. Search is user-triggered, paginated and cached by source; one source failing must not break the others. Never download full books just to show search results.

## Explicit permissions and licences

The app's policy is an action-level decision, not a boolean imported flag:

1. Record the exact edition/asset, rights holder or authorised issuer, licence identifier/version and canonical text, source and evidence URLs, required attribution/notices, permitted actions and applicable conditions. A direct grant also records recipient/scope and any territory, duration or lending limits.
2. Keep the evidence or its sealed snapshot/hash and verification audit record. A signature proves who issued a statement only when the issuer/key is trusted; it does not itself prove copyright ownership.
3. Notables catalogue grants require rights review on www and verifiable issuer/asset binding. A user-added API cannot mark itself trusted merely by returning allowed=true. A user-supplied licence claim remains unverified until an accepted verification path establishes the grant.
4. Unknown/unverified redistribution rights leave file sharing and export unavailable. Importing a personally supplied file permits the personal-reading workflow, not a claim that Notables can distribute it. Do not relabel an import as original authored work to bypass policy.
5. Separate read/access, offline acquisition, text copying, canonical-link sharing, file sharing/export and social capabilities. A public catalogue URL is not evidence of downloadable content, and a readable preview is not a full-book entitlement. Unsupported protected loans/DRM are opened through the source's supported external path or refused; never bypassed.
6. Preserve attribution and licence notices when an action is explicitly allowed. Apply the actual licence conditions; do not impose expiry/revocation or DRM restrictions that contradict an applicable open licence. Expiring lending/personal entitlements are distinct from perpetual public licences.
7. Enforce action checks in the native core/download/export paths and on www where relevant, as well as the UI. The app has no publish/upload-as-publication command. Readers can inspect a plain Permissions/source panel explaining the actual allowed actions and evidence status.

A metadata label alone does not clear rights. Creative Commons itself explains that licences do not warrant ownership/clearance of every third-party right; therefore the verification record must say what was checked rather than present a universal legal guarantee. [CC licensing considerations](https://creativecommons.org/share-your-work/licensing-considerations/version4/), [CC licence terms](https://creativecommons.org/licenses/by/4.0/legalcode.en).

## Responsive reading and social experience

Retain the approved PhoneLibrary/PhoneReader and existing wide reader references, app colours, header rhythm and WindowFrame. Review new states in the existing native window before accepting them.

- Home: Continue reading and real library/source recommendations, with honest empty/offline states.
- Library: downloaded/imported/acquired items, collections, progress and clear Import/Add source access. Authored-work previews are explicit, not normal notebook folders masquerading as external books.
- Discover: aggregate enabled sources with a source filter and visible attribution; distinguish preview, accessible download and external acquisition. Do not retain an empty Store pretending a catalogue exists.
- Navigation: the same destinations remain reachable on phones and desktop. Desktop sidebar and compact navigation/search use available pane width; intermediate sizes must work continuously. Keep the app-level route back to Notes.
- Details/reader: readable covers and text, contents and compact controls, stable opening/return/resume, no layout jump when controls show, safe-area clearance, keyboard-accessible controls and real touch/page-turn checks. Reuse approved mobile gallery sizing and respect actual content width.
- Social: local Saved is always identifiable as personal state. Public likes/comments/replies and content/comment/user reports are available only through an authenticated source capability; require real success/error/pending responses. Imported files and manuscript previews without a public identity get private annotations, not pretend public discussion. Public comment/report handling includes server-side moderation, author identity and duplicate-safe submissions.

## Integrated build order and completion gate

One approved Books workstream, with these implementation dependencies rather than repeated unrelated redesigns:

1. Define/migrate the independent library/document/source/licence model and core permission boundary. Keep existing Notes manuscripts and exports intact; remove publishing/distribution controls from reader-facing Books.
2. Implement transactional local EPUB import first and source catalogue/acquisition adapters. Retain the existing import bounds (300MB input,20000 archive entries,1.5GB expanded,200:1 per-entry compression), reject traversal/XML entities, and leave no partial book on failure. Sanitise rendered content; never execute book scripts or silently fetch remote resources. Notables remains the default identity; additional sources remain additive. Bind downloads to the actual edition, licence and verified supported asset.
3. Connect real document reading, locators/resume, contents, search and annotations; then authenticated source social/report actions. Keep optional unsupported audio/formats honest rather than introducing fake success paths.
4. Refine the complete flow across phone, intermediate/tablet and desktop layouts together. Verify actual source results, long titles/covers, offline/resume and import failure/cancel cases in the same native reference window, then physical iOS/Android confirmation.

Do not call Books complete until a real external book can be acquired/imported, read, closed and resumed; additional sources coexist with Notables; restricted actions are denied by core checks; no publication occurs in the client; and social/report operations correspond to real service responses. API/service availability, advanced-format support and physical-device checks remain explicit gates, not assumed completion.

## References and fixtures

- Existing spec and scope: index.md, rationale.md and docs/scope/scope.md feature26. They are historical where they conflict with the owner decisions above.
- Current code: Books routes/components/features; core BookConfig/artifacts/export; www routes. Review checkpoint commit8eec99f.
- Saved visual boards: PhoneLibrary, PhoneReader, PhoneBook and SiteReader/Flip variants under snapshots/canvas/project.
- Earlier implementation/reference review: /home/laniina/pherus/notables/docs/reviews/2026-10-22-books-reader.md and books-research.md. Historical device evidence there does not qualify the current implementation.
- [OPDS2](https://specs.opds.io/opds-2.0.html): catalogue metadata/acquisition protocol, not a copyright grant.
- Internet Archive development EPUB fixtures belong under ignored tools/fixtures/books.local with a manifest, original item/primary-source URLs, source rights statements and hashes. Do not bundle, publish, or seed them as licensed public catalogue content. A source's public-domain-in-USA statement must retain that territorial scope and is not recorded as verified worldwide redistribution permission. No app import is claimed until the importer exists.

Development fixtures prepared2026-12-13: Pride and Prejudice (Archive prideandprejudic42671gut,281287 bytes) and The Nursery Alice (thenurseryalice55040gut,180656 bytes). Both have EPUB mimetype application/epub+zip; downloaded bytes match the item SHA1, and local SHA256 values plus full metadata are recorded in books.local/manifest.json. This checks file identity, not ownership or licence validity. Neither has been imported into the current app.
