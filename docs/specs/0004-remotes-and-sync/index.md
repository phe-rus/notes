# 0004. Remotes and sync

**Date**: 2026-12-04
**Status**: Proposed

## Summary

A remote is any place that holds copies of your sealed files: a pointed folder, a device on your network, or Notables Cloud. Sync copies the files each side is missing and never overwrites anything. It needs no merge step, because merging already happens inside each note (spec 0002). You turn it on with one switch and see one status line. The cloud stays cheap because files are small, are never rewritten, and images download only when you open them. Free cloud space is a placeholder of 20 MB until payments are designed.

## Requirements

**User stories**:
- As a notebook owner, I want to turn on sync and find my notebook on my other phone or laptop, so that my work continues and does not start again.
- As a notebook owner on the same network as my laptop, I want my iPhone and laptop to sync with no account, so that I can work on either one.
- As a notebook owner, I want a full cloud to pause uploads and nothing else, so that I never lose notes or get a scary screen.
- As a notebook owner, I want to turn sync off or delete my cloud copy whenever I like, so that the cloud is never a trap.
- As a notebook owner, I want to export a sealed copy with one tap and open a notebook from a zip or folder, so that my notes are never trapped on one machine.

**Acceptance criteria** (the contract, each independently checkable):
- **AC-1 (one switch)**: Turning on Notables Cloud needs only a sign in. There is no device list, no pairing screen and no choice of route. On a second device, signing in lists the account's notebooks (`GET /notebooks`), and the device opens the one whose cloud id it can derive from a key it holds, or the only one. Unlocking (keychain, nearby approval or recovery words, spec 0003) then shows the notebook, and edits flow both ways.
- **AC-2 (sealed files only)**: A remote, including the cloud, receives only files from `.notes/`. It never receives the readable mirror. A byte scan of a remote finds none of the marker strings in any file, and `notebook.json` is the only plain file.
- **AC-3 (copy what is missing)**: After a sync, both sides hold the same files (`notebook.json`, `docs/`, `blobs/`), except blobs not yet fetched on demand, `.hist` files (they stay local in v1), and update files an owner retired after compaction. A second sync with no changes transfers nothing. An interrupted transfer resumes and never leaves a half written file in use.
- **AC-4 (never overwrite)**: Sync only creates files. It never replaces an existing file on either side, and renames into place refuse to replace. A file that exists with the same name and a different size is reported as damaged and left alone. Two names are the exception: `tombstone.bin` (any copy that authenticates is accepted) and `notebook.json` (a copy with a higher `headerRevision` replaces an older one, because a recovery slot can be added later, see spec 0003).
- **AC-5 (safe deletes)**: Sync deletes only: (a) a device's own update files, and its own snapshots that a newer snapshot covers, from a remote, after a snapshot that covers them is on that remote (coverage is judged by comparing the update's clock range with the opened snapshot's state vector, never by file name); (b) a local copy of another device's update file that its owner deleted and the remote no longer lists, only when a covering snapshot is present locally, applied last in a round; (c) every file under an id whose tombstone has opened and matches its directory, locally and on the remote, by any device. A missing, empty or unreachable remote never deletes any local file. Compaction records the names it retires in a local `own_deleted` set. The engine never downloads those names again, and never uploads a name that a remote lists as deleted or that a local snapshot already covers. A cloud delete removes the stored object at once.
- **AC-6 (merge through a remote)**: Two devices edit different blocks of one note while offline, then sync through a remote in either order. Both end with the same note (builds on spec 0002, AC-4).
- **AC-7 (wrong notebook refused)**: A remote whose `notebook.json` holds another `notebookId` is refused before any file moves. An empty remote is claimed by uploading `notebook.json` first.
- **AC-8 (pointed folder)**: Files go into a pointed folder by temp file then rename. A file that arrives partly (it fails to open) is not ingested and is retried. A folder inside the notebook folder is refused. If the drive disappears, sync pauses with one calm line, nothing is lost, and it resumes when the folder returns.
- **AC-9 (cloud quota)**: Free space Q is `FREE_QUOTA_BYTES`, provisionally 20 MB, set on the server and changeable without an app update. A `docs/` file is accepted when `docBytes + blobBytes + size <= Q`. A blob is accepted when `blobBytes + size <= 0.75 * Q` and the total also fits. A snapshot may use a reserved headroom `SNAPSHOT_HEADROOM_BYTES` above Q, so compaction can still run when the cloud is full. Only live objects count (not `notebook.json`, not deleted rows). When something does not fit, only that upload pauses and the status shows Paused (cloud full) as one quiet line. Local notes and downloads keep working and nothing is deleted. A document that references a blob whose upload is paused still uploads. Blobs are never deleted in v1.
- **AC-10 (cloud cost shape)**: Sync cost grows with the number of changed files, not the total, through a change cursor. Attachments upload before the documents that use them when they fit, and download when opened, plus the attachments of the 50 most recent notes by change order (up to 25 MB) on Wi Fi. While the app is focused the cloud is checked about every 15 seconds with one cheap `changes` read, otherwise every 5 minutes. A local edit syncs within about 5 seconds.
- **AC-11 (cloud access)**: Only the signed in owner can read or write a cloud notebook. Others get 403. A notebook is addressed by a `cloudId` derived from the master key (`HKDF-SHA-256(MK, "ntbl/v1/cloudid", notebookId)`), never by the plain `notebookId`, so a stranger who learns the notebook id cannot claim it first. A second account that opens a claimed id sees Paused (not owner). Paths must match the sealed layout, files over `MAX_FILE_BYTES` are refused, and requests are rate limited (429).
- **AC-12 (image size, built in feature 11)**: An image added to a note is resized to at most 2048 pixels on its long edge and saved as WebP before it enters the notebook, and never exceeds `MAX_FILE_BYTES`. An original is kept only on the device that added it, and only if the user asks.
- **AC-13 (nearby, same key)**: Two devices that both hold the key sync automatically when both apps are open on one network, with no prompt and no account. A device without the key can read and write nothing.
- **AC-14 (nearby, new device)**: A device without the key opens the notebook from a nearby device after one approval. Both screens show a 6 digit code. The code is bound to the handshake by a commit then reveal step, so a man in the middle cannot choose keys that make the two codes match. The key never travels unprotected. A declined or mismatched code aborts with nothing copied. Failed attempts and approval prompts are both rate limited, with a 5 minute cooldown after three.
- **AC-15 (one status)**: Sync shows one status for all remotes together: Syncing beats Paused beats Up to date, and "Synced X ago" uses the oldest remote. Paused reasons are offline, folder missing, wrong notebook, signed out, token expired, not owner, cloud full, cloud copy deleted, file too large, update required, and locked. A first sync shows file counts and brings notes down one at a time. There is no conflict screen and no per device list.
- **AC-16 (photocopy)**: One tap exports a sealed zip whose root is the content of `.notes/`. A zip, or a bare `.notes/` folder, can be opened as a notebook and then unlocked. Export first fetches images missing on this device when a remote is reachable, otherwise it says "N images are not on this device" and exports without them. Settings shows one line, "Last copied: never / 12 days ago", set only when an export finishes (a sync does not set it).
- **AC-17 (leave any time)**: Turning sync off keeps every local file. "Delete my cloud copy" removes the cloud copy after a confirmation, leaves a deleted marker, and leaves every device untouched. Other devices see the marker and show Paused (cloud copy deleted). Only the owner turning sync on again recreates the cloud copy.
- **AC-18 (offline)**: Every local feature works with no network. Sync reads and writes `.notes/` only while the crypto status is Unlocked (spec 0003). `identify`, the key approval flow and the `HeaderMissing` repair run while locked. The separate lock on locked items does not stop sync, and their attachments are not prefetched because their references are sealed twice.
- **AC-19 (versions and slow tools)**: A file with a newer envelope version is classed unsupported and set aside, never counted as damaged. A notebook whose `formatVersion` is newer than the app pauses sync (update required). A partly arrived file from a slow sync tool is retried with growing delays, and reported damaged only after its size has been stable for over 10 minutes.

## Decision

**Chosen option**: Option 1: Plain remotes behind one interface, synced by copying the files the other side lacks.

A remote can list, read and create files and delete its own. The sync engine compares file names, copies what is missing in each direction, ingests every download only after it opens and authenticates, and never overwrites. Three remotes implement the interface: a pointed folder, a nearby device, and Notables Cloud (a Cloudflare Worker with R2 for file bytes and one Durable Object per notebook, with SQLite inside, for the name index, change order and quota).

**Implementation skills**: `cloudflare`, `workers-development`, `cf-cli` (Agent Skills listed for this session, to consult for the Worker part at build time).

Reasoning and options: see [rationale.md](rationale.md).

## Feature design

### The remote interface (module `core/remote`, no `tauri` import)

| Function | Inputs | Outputs | Key errors |
|---|---|---|---|
| `identify` | none | `notebookId?` from the remote's `notebook.json`, `kind` | `Unreachable`, `Unauthorized`, `NotOwner`, `CloudDeleted` |
| `list` | `after` cursor?, `limit` | entries `{path, size}` and a next cursor | `Unreachable`, `CursorTooOld` |
| `changes` | `after` cursor | new entries and deletions, next cursor (optional fast path, defaults to `list`) | `CursorTooOld` |
| `read` | `path`, byte `range`? | a byte stream | `NotFound`, `Unreachable` |
| `create` | `path`, bytes | `Created`, or `Exists` when the same size | `SizeMismatch`, `QuotaExceeded {scope}`, `TooLarge`, `BadPath` |
| `put_header` | bytes of `notebook.json` | replaces it only if `headerRevision` is higher | `Stale` |
| `delete` | `path` | none | `NotFound`, `Unreachable` |
| `usage` | none | used and limit, if the remote has a limit | `Unreachable` |

`create` never replaces. The nearby remote implements only `identify`, `list` and `read`, because each side pulls from the other.

### One sync pass (per remote, one at a time)

1. Check the crypto status is Unlocked (spec 0003). Only `identify` and the key approval flow may run while locked.
2. `identify`. If the remote has a different `notebookId`, refuse (AC-7). If it has none, `create` `notebook.json` first.
3. Get the remote's files (`changes` since the saved cursor, else `list`) and record them in `remote_files`. Compute downloads as remote minus local, minus names in `own_deleted`, minus updates that a local snapshot covers. Compute uploads as local minus remote, minus names the remote lists as deleted, minus names in `own_deleted`, minus updates that a local snapshot covers. Ignore `tmp/` and `*.hist`. Downloads are always computed from `remote_files` minus local, so a file that failed is not lost when the cursor moves.
4. Upload attachments first, then documents (snapshots before update files). Deleting is tracked per remote: a retired update is deleted from a remote only after a covering snapshot is on that remote, even when the same device has a folder and the cloud.
5. Download tombstones first, then snapshots and update files, one note directory at a time. Attachments download on demand. Put each download in `tmp/`, open it with the `Sealer` (the path gives the document id for the authentication data), and rename it into place with a rename that refuses to replace. A file that fails to open is retried with growing delays (AC-19). A download that returns NotFound because the owner compacted meanwhile is skipped, not an error.
6. Apply deletions last (AC-5).
7. Send the changed ids to the watcher in spec 0001, save the cursor and state.

Triggers: a local write (after the 2 second batch in spec 0002, so within about 5 seconds), app start, app to foreground, a network change, a folder change event plus a relist every 60 seconds while open (pointed folder), a new nearby device, and the cloud check in AC-10. Download parallelism is 4, upload parallelism is 4. Failures back off from 5 seconds to a 15 minute limit, with jitter.

### Pointed folder

The remote folder holds the same layout as `.notes/` without `tmp/` (`notebook.json`, `docs/`, `blobs/`), so it is itself openable as a notebook. It must be empty or already hold this notebook's layout, never a non empty unrelated folder. The app copies sealed files into it, using the folder's own `tmp/` and a rename that refuses to replace. It rejects a folder inside the notebook folder or inside `.notes/`. If the folder is missing, state is Paused (folder missing), and a missing or empty folder is never read as "everything was deleted". It does not trust the sync tool's timing: it relists every pass, and ingests only files that open. A partly arrived `notebook.json` is retried, not treated as a missing one.

### Nearby remote (gated by a spike, see Build plan)

- **Discovery**: DNS-SD service `_notables-sync._tcp`, advertised only while the app is open. The record carries a random session id and a protocol version, never the notebook id.
- **Channel**: TCP with a Noise `XX` handshake (X25519, ChaCha20 Poly1305, BLAKE2s), which gives an encrypted channel and a handshake hash with no certificate authority.
- **Both devices hold the key**: after the handshake each side sends a salted notebook tag inside the channel, `HMAC-SHA-256(nearby key, salt)`, to find the notebook they share. Each then proves the key with a role labelled proof, `HMAC-SHA-256(nearby key, label || handshake hash)` where the label is `"init"` or `"resp"`, so a stranger cannot echo a proof back. Proofs are compared in constant time. `nearby key = HKDF-SHA-256(MK, "ntbl/v1/nearby", notebookId)`. A matching proof means automatic sync with no prompt (AC-13). A failed proof is treated as a stranger.
- **New device without the key** (AC-14): it shows "Looking for your notebook" and a 6 digit code, and the existing device shows "Allow this device to open your notebook?" with the same code for 60 seconds. Noise XX alone does not stop a man in the middle from grinding keys until the codes match (about a million key operations), so the code is committed first. The new device sends `SHA-256(its nonce)` before the handshake ends, and reveals the nonce after the other side's contribution is fixed. The code is `SHA-256(handshake hash || both nonces)` as a number modulo 1,000,000, padded to 6 digits. If the user taps Allow, the existing device sends the notebook folder name (the only readable label, names are sealed), `notebookId` and the master key inside the channel, and the new device stores the key in its keychain. The device name shown in the prompt is an untrusted label, since a stranger can pick any name.
- **Files**: after both are keyed, each side pulls from the other. In v1 both send the full sorted `name:size` list (about 250 KB for 5,000 files), and each fetches what it lacks with `read`. Shard digests (one per `docs` shard and one per `blobs` shard) are a later optimisation. Nearby has no delete channel, so it follows the same download and upload rules as every remote and never resends a retired name.
- **Limits**: iOS and Android suspend background apps, so both apps must be open. iOS asks once for local network permission. Desktop firewalls may ask once. Whether Tauri mobile can do any of this is unproven (spike S1).

### Notables Cloud (Cloudflare Worker, R2 for bytes, a Durable Object per notebook for the index; a separate deploy unit under `cloud/`)

**Data model sketch** (the cloud side; the app side is in the next block):

| Entity | Key | Fields | Relationships |
|---|---|---|---|
| `notebooks` (Durable Object, one per `cloud_id`) | `cloud_id` (derived from the master key) | `owner_id` (PassID account), `created_at`, `used_doc_bytes`, `used_blob_bytes`, `epoch` (random, new when recreated), `retained_from_seq`, `deleted_at?` | 1 to N files |
| `files` (its SQLite table) | `path` (unique) | `size`, `kind` (doc or blob), `seq` (one increasing change log), `state` (`reserved`, `live`, `deleted`), `deleted_at?` | N to 1 notebook |
| Object (R2) | `<cloud_id>/<path>` | the sealed bytes | 1 to 1 with a `live` row |

**App side** (device local, in the app data folder, rebuildable, never in `.notes/`):

| Entity | Key | Fields |
|---|---|---|
| `remotes` | `remote_id` (random) | `kind` (`folder`, `cloud`, `s3`), `label`, `config` (folder path, or cloud account id and `cloud_id`), `enabled`, `cursor?`, `epoch?`, `state`, `last_sync_at`, `last_error?` |
| `remote_files` | `remote_id`, `path` | `size`, `seen_at` (what this device knows the remote holds, saved page by page with the cursor) |
| `own_deleted` | `path` | names this device retired by compaction, never downloaded or uploaded again (rebuilt from the file names a device wrote if config is lost) |

Nothing is stored for nearby devices. A device that holds the key proves it each time (AC-13), so there is no list of devices to keep or show.

**State transitions** (per remote):

```
off ──enable──▶ connecting ──ok──▶ idle ⇄ syncing
connecting ──refused──▶ paused(wrong_notebook | signed_out | token_expired | not_owner | update_required | locked)
idle or syncing ──network or folder lost──▶ paused(offline | folder_missing)
syncing ──upload does not fit──▶ paused(cloud_full | too_large), local work and downloads continue
syncing ──cloud marker found──▶ paused(cloud_deleted), only the owner turning sync on again recreates it
paused ──condition clears──▶ connecting
any ──disable──▶ off   (local files untouched)
```

**API surface** (cloud, all under `/v1`, bearer token from PassID, JSON errors `{error, detail?}`):

| Endpoint | Method | Key inputs | Key outputs | Auth | Key errors |
|---|---|---|---|---|---|
| `/notebooks` | GET | none | the account's notebooks: `cloudId`, `createdAt`, `usedBytes` | owner | 401 |
| `/notebooks/{cloudId}` | PUT | `cloudId` | 201 created or 200 already yours, usage | owner | 403 owned by another account, 410 deleted marker present |
| `/notebooks/{cloudId}` | GET | none | `usedDocBytes`, `usedBlobBytes`, `quotaBytes`, `blobShare`, `epoch` | owner | 403, 404, 410 |
| `/notebooks/{cloudId}` | DELETE | none | 202, a deleted marker is written and uploads are refused while a background job removes the objects and rows | owner | 403 |
| `/notebooks/{cloudId}/files/{path}` | PUT | bytes, `Content-Length` | 201, or 200 if it exists with the same size | owner | 400 bad path, 409 size differs, 413 too large, 507 quota with `scope` doc or blob, 410, 429 |
| `/notebooks/{cloudId}/files/{path}` | GET | optional `Range` | bytes | owner | 404, 410 |
| `/notebooks/{cloudId}/files/{path}` | DELETE | none | 204, the stored object is removed at once | owner | 404, 410 |
| `/notebooks/{cloudId}/changes` | GET | `after` seq, `epoch`, `limit` (max 500) | items `{path, size, seq, deleted}`, `next`, `hasMore` | owner | 410 cursor older than `retained_from_seq` or a different epoch |
| `/notebooks/{cloudId}/files` | GET | `after` path, `limit` | `{path, size}` items, `next` | owner | 403 |

Valid `path` values are exactly `notebook.json`, `docs/<2 hex>/<32 hex>/<file>` where the 2 hex shard equals the first two characters of the id, and `blobs/<2 hex>/<32 hex>.bin` with the same shard rule, with a file name from the sealed layout in spec 0002. Anything else is a 400. The change log is one increasing `seq` per notebook. Deletions stay in `changes` for 30 days (`CHANGE_RETENTION_DAYS`), `retained_from_seq` records the oldest kept change, and a cursor older than that, or from another `epoch` (the notebook was deleted and recreated), gets 410, so the client falls back to a full `files` listing. The client saves the cursor page by page together with `remote_files`, and runs a full reconcile weekly to catch drift between the index and R2. A quota reservation is made in the Durable Object, which runs one request at a time per notebook, as one conditional update (`used + size <= limit`), then the object is written to R2 and its size checked against `Content-Length`, then the row becomes `live`. Reservations older than 1 hour are swept, and so are rows without objects and objects without rows.

**Value sourcing** (every value an action produces or displays, with its source):

| Action | Value produced / displayed | Source |
|---|---|---|
| Status pill | Up to date, Syncing, Paused and the reason | `remotes.state`, `last_error`, set by the sync engine |
| Status pill | "Synced 2 min ago" | `remotes.last_sync_at` |
| Quota line | Used and free | `GET /notebooks/{cloudId}` (`usedDocBytes + usedBlobBytes`, `quotaBytes`) |
| Quota | The limit and the 75 percent share | Worker environment `FREE_QUOTA_BYTES`, `BLOB_SHARE_PERCENT` |
| Choose uploads | Files this remote lacks | local listing of `docs/` and `blobs/` minus `remote_files` |
| Choose downloads | Files this device lacks | remote `changes` or `list` minus local listing |
| Lazy attachment | Which blob to fetch | the blob id referenced in the note body, read by the core |
| Identity check | Same notebook or not | `notebookId` in the local and remote `notebook.json` |
| Cloud owner | Who may write | PassID token `sub`, stored as `owner_id` at first claim. The token itself is kept in the OS keychain, never in app config (spec 0003, AC-3) |
| Cloud id | The name of the cloud notebook | `HKDF-SHA-256(MK, "ntbl/v1/cloudid", notebookId)` |
| Notebook picker | Which cloud notebook to open on a new device | `GET /notebooks`, and the one whose cloud id the device can derive from a key it holds, else the list by creation date |
| Covering snapshot | Whether an update may be dropped | the update's clock range compared with the opened snapshot's state vector, cached locally |
| Prefetch list | Which attachments to fetch ahead | blob ids in the 50 newest notes by change order, up to 25 MB |
| Nearby code | The 6 digits | `SHA-256(handshake hash)` mod 1,000,000, padded |
| Nearby device name | The label in the approval prompt | the OS device name where the OS allows it, else the model name. It is untrusted, a stranger can send any name. iOS may hide custom names (verify) |
| Last copied | The date shown in Settings | `lastCopiedAt` in app config, set when an export finishes |
| Wi Fi check | Whether to prefetch attachments | a small native plugin, since no Tauri API for network cost is known (unverified). Without it, attachments download only when opened |

**Key invariants**:
- A file is only ever created, never replaced, on a remote or locally, except `notebook.json` (higher `headerRevision`) and `tombstone.bin`. Sealed contents never change under a name.
- A download is ingested only after it opens and authenticates. The sync engine never writes an unverified file into `docs/` or `blobs/`.
- The only deletes are those in AC-5. An empty, missing or unreachable remote deletes nothing. A name in `own_deleted` or covered by a local snapshot is never downloaded or uploaded.
- A remote only ever receives files that exist in `.notes/`. The readable mirror, the index, app config and `tmp/` never leave the device.
- A cloud notebook has exactly one owner account, is named by a key derived `cloudId`, and every cloud call checks the owner.
- Quota is reserved in the notebook's Durable Object with one conditional update before bytes are stored, and a reservation that never completes is swept. A document is never refused while the total fits, and an attachment is refused above 75 percent.
- The cloud never receives a key, a passcode, a recovery word or a plain note.

**Security model**: The cloud, a pointed folder provider and a network observer see ciphertext only, plus random ids, sizes, timing, the PassID account id and the cloud id. They cannot forge a file, because every file authenticates against the key (spec 0003). They can delete files or serve an older valid one. The CRDT keeps an old file harmless. A hostile or old remote can also withhold a tombstone and serve old updates, so a purged note's content could reappear from that remote. That is accepted, and the cloud erase is deleting the objects at once, with no backups kept. A stolen PassID token lets an attacker download ciphertext, delete the cloud copy, or fill the free quota with garbage, but not read notes. Recovery is deleting the cloud copy and turning sync on again after signing in with a fresh token, and devices still hold full copies. The Worker validates every path, caps file size and file count, and rate limits by account. Nearby sync protects against a stranger on the network with the role labelled key proof and the committed comparison code. The comparison code is a short authentication string, not a secret, and the commit step is what stops a man in the middle from choosing keys to match it. Nearby also rate limits approval prompts. Account data and deletion rights are handled by PassID plus the cloud delete endpoint. No regulated data scope is named.

**Configuration required**:
- `FREE_QUOTA_BYTES`: free cloud space, provisionally `20971520` (20 MB) until payments are designed.
- `BLOB_SHARE_PERCENT`: the share of quota attachments may use, default `75`.
- `MAX_FILE_BYTES`: the largest single file, provisionally `26214400` (25 MB).
- `SNAPSHOT_HEADROOM_BYTES`: extra room above the quota for snapshots only, provisionally `2097152` (2 MB).
- `MAX_FILES_PER_NOTEBOOK`: provisionally `50000`, because bytes alone allow millions of tiny files.
- `CHANGE_RETENTION_DAYS`: `30`.
- `RATE_LIMIT_PER_MINUTE`: requests per account, provisionally `600`.
- `PASSID_JWKS_URL`: where the Worker gets PassID's public keys to check tokens. A prerequisite (see Follow-up).
- Cloudflare bindings: an R2 bucket `NOTEBOOKS` and a Durable Object class `NotebookIndex` with SQLite storage. A Cloudflare account and a deploy token, held by you, never in the repo.

**Critical test scenarios**:
- Happy path: device A writes notes, syncs through a pointed folder, device B opens it and sees the same tree, then B edits and A sees it, verifies **AC-1, AC-3, AC-6**
- Merge: A and B edit different blocks offline, sync through the folder, then through a fake cloud, in both orders, both end equal, verifies **AC-6**
- Idempotence: sync twice, the second moves no file. Kill the app mid download, restart, no half file is in use, verifies **AC-3**
- No overwrite and safe delete: a same name different size file is reported and kept. An empty remote and a missing drive delete nothing locally. An owner compacts and deletes its updates after the snapshot is uploaded, another device then drops its copy, verifies **AC-4, AC-5**
- Wrong notebook: point at a folder holding another notebook, nothing moves, verifies **AC-7**
- Privacy: a byte scan of a pointed folder and of the R2 bucket finds no marker string, and no mirror file is present, verifies **AC-2**
- Quota: fill a test cloud to 75 percent with attachments, the next attachment pauses, a text note still syncs, free space returns on delete, verifies **AC-9**
- Cost shape: a notebook with 5,000 files and 3 changes syncs with one `changes` call and 3 transfers, verifies **AC-10**
- Auth: another account gets 403, a bad path gets 400, an oversized file gets 413, verifies **AC-11**
- Nearby: two keyed devices sync with no prompt. A device without the key is shown the approval, a declined code copies nothing, a man in the middle test gets different codes, verifies **AC-13, AC-14**
- Leave: turn sync off, everything stays local. Delete the cloud copy, the objects and rows are gone, a second device shows Paused (cloud copy deleted) and does not upload again, verifies **AC-17**
- Photocopy: export, open the zip on a clean machine with the key, same tree, verifies **AC-16**
- Second device through the cloud: sign in, pick the notebook, unlock by keychain, by nearby approval and by recovery words, all end with the same tree, verifies **AC-1, AC-18**
- Claim squatting: a stranger who knows `notebookId` cannot claim the cloud notebook, a second account gets Paused (not owner), verifies **AC-11**
- Deleted names stay deleted: compact on device A, sync to a folder and the cloud, device B never re downloads or re uploads the retired names, a 410 forces a full listing and still resurrects nothing, a restored config rebuilds `own_deleted`, verifies **AC-5**
- Tombstone purge: a purged note's files disappear from the folder and the cloud on every device, verifies **AC-5**
- Header: add a recovery slot on one device, it replaces `notebook.json` on the remote and reaches the others, verifies **AC-4**
- Full cloud: at 100 percent the status is Paused (cloud full), a snapshot still uploads within the headroom, free space returns after deletes, verifies **AC-9**
- Slow tool and versions: a partly arrived file is retried and not reported damaged, a newer envelope or format version pauses with update required, verifies **AC-19**
- Status and first sync: two remotes aggregate to one status, a first sync shows counts and notes appear one at a time, verifies **AC-15**
- Polling, rate limit and Range: a second open device sees an edit within about 15 seconds, the rate limit returns 429, a Range read returns the slice, verifies **AC-10, AC-11**
- Nearby man in the middle: a grinding attacker cannot make the two codes match because of the commit, an echoed proof is rejected, verifies **AC-14**
- Export with missing images: the export fetches them or reports the count, verifies **AC-16**
- Offline and locked: with no network everything local works, and sync does nothing while locked except `identify` and the key flow, verifies **AC-18**

## Build plan

Tracer Bullet, as the scope says: one real note travels from one device to another through the simplest remote first, then each remote and rule thickens that thread.

1. Define the `Remote` trait and the app side `remotes` and `remote_files` tables, and write the sync engine against an in memory fake remote, satisfies **AC-3, AC-4**
2. Tracer thread: the pointed folder remote. A note written on simulated device A reaches simulated device B through a folder and back, ingested through `tmp/` and verified by opening, satisfies **AC-3, AC-6, AC-2**
3. Safe deletes: the `own_deleted` set handed over by compaction, coverage by state vector, per remote deletes, tombstone purge on remotes, the `notebook.json` and `tombstone.bin` exceptions, satisfies **AC-4, AC-5**
4. Pointed folder rules (refuse inside the notebook folder, partial files, drive missing and back), the wrong notebook check, and the single status state machine in the UI, satisfies **AC-7, AC-8, AC-15, AC-18**
5. Photocopy: export a sealed zip, open from a zip or folder, and the "Last copied" line, satisfies **AC-16**
6. Spike S1 (a day or two): on a real iPhone, an Android phone and a laptop, prove device discovery, the local network permission and a Noise handshake with the numeric comparison, from a Tauri build. Decide go or no go for tasks 7 and 8, satisfies **AC-13, AC-14**
7. Nearby remote for two keyed devices: discovery, handshake, key proof, shard digests and pulls both ways, satisfies **AC-13**
8. Nearby approval for a new device: the Looking for your notebook screen, the comparison code, key delivery to the keychain, the cooldown, satisfies **AC-14**
9. Notables Cloud Worker: the Durable Object and its SQLite schema, R2 storage, quota reservation, the cloud id rule, PassID token check, the endpoints in the API table, rate limits, the sweeps, the deleted marker and the 30 day retention, satisfies **AC-9, AC-10, AC-11, AC-17**
10. Cloud remote in the app: sign in with the token in the keychain, list and claim the notebook, cursor sync with epoch, polling, lazy attachments and the prefetch list, attachments before documents, the quota behaviour and the quiet line, satisfies **AC-1, AC-9, AC-10, AC-15**
11. Turn sync off and Delete my cloud copy, satisfies **AC-17**
12. Image rules with feature 11: resize to 2048 pixels, WebP, the file size cap, optional device only original, satisfies **AC-12**
13. Fixtures and the two device test harness running every scenario above against the folder, a fake cloud and the real Worker locally, satisfies **AC-1 to AC-19**

## Consequences

**Positive**:
- One idea covers every route, so a new remote means one small adapter, not a new sync design.
- Nothing is ever rewritten or merged by the server, so the cloud cannot corrupt a note and stays simple to run.
- Cost follows changes, not notebook size. Text is tiny and images are compressed and lazy, so 20 MB goes a long way for notes and a short way for photos.
- A person with no account can still sync an iPhone and a laptop on one network.

**Negative / tradeoffs**:
- A nearby sync needs both apps open. Phones will not sync in the background in the first release.
- The Worker, a Durable Object and R2 add a third code area (`cloud/`) and an account to operate. Spec 0001's two code areas rule is for the app, and this deploys separately.
- Many small files mean many requests on the first sync of a big notebook (one per file), and a large first sync could use a lot of a free Workers plan. That is cheap in money and slow only once. A bulk read can come later. File count is capped by `MAX_FILES_PER_NOTEBOOK`.
- With 20 MB free, a photo heavy notebook fills attachments quickly. The number is a placeholder and the behaviour does not depend on it.
- A cloud copy deleted by a stolen token has to be rebuilt by turning sync on again after a fresh sign in. Blobs are never deleted in v1, so photo heavy notebooks only grow toward the 75 percent limit.
- A device that never opens a note again keeps old update files for it. Owners delete their own, and the others drop copies on sync (AC-5), but a device that is offline for a very long time catches up late.

**Neutral**:
- The cloud sees file sizes and timing, as any copy of `.notes/` does (spec 0003).
- The devices idea stays out of the product. Nothing lists or removes devices. Cutting off one lost phone needs key rotation, which spec 0003 only reserves.

## Follow-up

- [ ] PassID has no spec in this repo. The Worker assumes PassID issues tokens it can check with public keys (`PASSID_JWKS_URL`). Confirm that, and design the sign in screen with PassID.
- [ ] Payments and free quota: 20 MB is provisional. Decide the real free size, the paid tiers and what happens on a downgrade (uploads pause, nothing is deleted) when payments are designed.
- [ ] Spike S1 (build task 6) must report before tasks 7 and 8. If Tauri mobile cannot do local discovery, nearby sync may move behind a native plugin or be dropped, and a new device then uses the cloud, the keychain or the recovery words.
- [ ] Confirm current Cloudflare facts at build time: R2 prices, Durable Object SQLite limits, request limits on the free and paid plans, how R2 and a Durable Object behave together on a failed write, and whether Worker rate limiting is accurate enough. I have not checked any of them.
- [ ] Confirm the `snow` crate (Noise) and an mDNS crate for Rust, and the iOS and Android discovery APIs, in spike S1.
- [ ] iOS may hide custom device names from apps. Check what name can be shown in the approval prompt.
- [ ] Decide when background sync on phones is worth building (push to wake, iOS background tasks). Not in this spec.
- [ ] `.hist` files stay local in v1 because the name `<date>.hist` would collide across devices. Decide with feature 13 whether to add the device id to the name and sync them.
- [ ] Amend spec 0002 (done in this change, see its AC-3 and invariants) and spec 0003 (`notebook.json` gains a `headerRevision` and is rewritten whole when a recovery slot is added). Check both before build.
- [ ] Blob lifecycle: nothing deletes blobs in v1. Define reference counting in feature 11, and say what happens to quota until then.
- [ ] A bulk read response for a first sync of a very large notebook, streamed and stored as nothing.
- [ ] Update `docs/scope/scope.md` feature 9 to link this spec, and add the S3 compatible remote as a later adapter on the same interface (the `s3` kind is reserved, not specified here).
- [ ] The nearby protocol should get a short written test vector set (handshake hash, code) so the iPhone, Android and desktop builds agree.

## Rationale

Reasoning and options: see [rationale.md](rationale.md).
