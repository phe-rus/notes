# 0004 Rationale: Remotes and sync

This is the decision record for [index.md](index.md). The build does not need to read it.

## Context

> ⚠️ Premise note: This spec leans on two things that are not settled elsewhere. PassID has no spec in this repo, so the cloud's sign in is an assumption (tokens the Worker can check with public keys). And nearby sync on phones depends on a capability nobody has proven for a Tauri mobile build (finding devices on a local network and holding a connection). The first is a prerequisite to confirm. The second is why the nearby work sits behind a spike, so a no go result costs a day or two and not a feature.

The notebook is a folder of sealed files. Spec 0002 made every device write only its own files, so no two devices ever write the same file, and merging happens inside each note when it is opened. That settled the hard part of sync. What is left is moving files: getting a note you wrote on an iPhone onto an Android phone or a laptop, without the user thinking about it, without an account when they are on the same network, and without a cloud bill that grows with every edit.

Several forces shape it. Normal people must see one switch and one line of status, not devices, pairing or routes. The key cannot sit in the folder or the cloud (spec 0003), so a new device needs a safe way to get it. The readable mirror must never reach a sync provider (spec 0002, AC-17). Files are small, sealed and never rewritten, so the cost of a cloud is requests and attachments, not text. And phones will not run in the background, so sync happens while the app is open.

## Options considered

### Option 1: Plain remotes, copy the files the other side lacks (chosen)

A remote can list, read and create files. The engine compares names, copies what is missing both ways, and verifies every download by opening it. The pointed folder, a nearby device and the cloud are three adapters of one interface.

**Pros**:
- One mechanism for every route. A new remote is a small adapter.
- The server never merges or interprets anything, so it cannot corrupt a note and is cheap to run.
- Idempotent and resumable, because files are immutable and named uniquely.

**Cons**:
- First sync of a big notebook moves many small files.
- Needs a name index on the cloud to keep ordinary syncs cheap.
- No live typing between devices, only sync within seconds.

### Option 2: A sync server that relays edits live

Devices hold a connection to a server that forwards each edit as it happens, like a collaborative editor.

**Pros**:
- Edits show up on the other device almost instantly.
- Good for sharing a note between people later.

**Cons**:
- Needs an always on server per notebook, which is the cost the user wants to avoid.
- Does not help the pointed folder or the no account same network case.
- More failure states: dropped connections, replays, ordering.

### Option 3: Packed files (several notes per file)

Combine many small files into larger packs to cut file counts.

**Pros**:
- Far fewer files for sync tools and fewer requests.

**Cons**:
- Compaction rewrites large files, so every compaction re uploads data that did not change. That is the cloud cost the user rejected.
- Real erase and per note damage isolation get harder.

### Option 4: Rely on third party sync tools only

Put the notebook folder inside iCloud, Dropbox or similar and do nothing.

**Pros**:
- Nothing to build for the first release.

**Cons**:
- The readable mirror would be uploaded to a provider that can read it.
- No iPhone to Android path with a single provider, and no control over timing or partial files.
- Fits the pointed folder only, and that is already Option 1's first adapter.

## Rationale

Option 1 follows from spec 0002. Because files are immutable and uniquely named, "does the other side have this file" is a yes or no by name, and no version numbers, merge protocol or server logic are needed. That gives the cheapest possible cloud (a mirror), the same behaviour on every route, and failure handling that is easy to reason about: a file either arrives and opens, or it does not and is tried again.

Option 2 buys live typing, which nobody asked for, at the cost of a server that is on all the time. Option 3 fights the cost goal directly. Option 4 is the pointed folder with no design around it, and it cannot protect the mirror or reach another platform. The spec keeps Option 4's one good idea, a user pointing at a folder, as the first adapter and builds the rest around it.

### The smaller decisions

**Verify before ingest.** Sync reads and writes files only while the notebook is unlocked, and every download is opened before it enters `docs/` or `blobs/`. This detects partial files from sync tools without trusting their timing, and it is why the engine does not need a length field in the envelope. Runner up: trust file size stability, which is fragile.

**Cloud name index in a Durable Object.** One Durable Object per notebook (with SQLite) holds the names, sizes, one increasing change number and the quota. It runs one request at a time, so the quota check is one conditional update with no race between a separate index and R2, and the change number comes for free. A client asks "what changed since N" and pays for changes, not the notebook. Runner up: D1 plus R2, which needs a reservation scheme to avoid a race and has no interactive transactions (unverified). Listing R2 by prefix on every sync was rejected: it costs a list request per shard each time.

**Quota split.** Text may fill all of the quota and attachments only 75 percent, so a full photo album can never stop notes from syncing. With the 20 MB placeholder, that is about 15 MB of attachments, tens of compressed photos. The number is expected to grow when payments are designed, and the behaviour does not change.

**Lazy attachments.** Documents download in full because the index needs them, and attachments download when opened. A new device is useful in seconds and the cloud serves far fewer bytes. Cost: an image is missing offline until it was opened once.

**No device list.** The nearby remote proves the key each time, so nothing remembers devices, and nothing needs a screen to manage them. The cost is that revoking one lost phone needs key rotation, which spec 0003 only reserves.

**Nearby approval by comparing a code.** Options were a QR code (the user already called pairing a trap), a code typed on one side (can be guessed online), and a number both screens show that the user compares (like Bluetooth numeric comparison). The last is the least work for the person and has nothing to type, but a plain handshake hash is not enough: a man in the middle could grind keys until the two codes match. So the code is committed before it is revealed, as in ZRTP. Runner up: a password authenticated key exchange, or recovery words only, which is always available as a fallback.

**Noise over TLS.** Noise gives an encrypted channel and a handshake hash that both sides can turn into the comparison code, with no certificate authority and no certificate to manage on a phone. Runner up: TLS with pinned self signed certificates.

**Deleting.** Owners delete their own update files from a remote only after a covering snapshot is on that remote, judged by state vector and not by file name. Other devices drop their copy afterwards, and any device may remove the files of a tombstoned id. Compaction hands the retired names to the sync engine so it never fetches them back. This needs two small exceptions in spec 0002's rule that a device deletes only its own files, and they are written there. The rule is guarded so that a missing remote can never cause a delete.

**Cloud id.** The plain `notebookId` is visible to anyone on a network where nearby sync runs, so claiming a cloud notebook by it would let a stranger lock the owner out. The cloud id is derived from the master key, so only a key holder can name it.

**Delete my cloud copy.** It leaves a marker, so other devices stop and say so, instead of silently uploading everything again. That keeps the leave any time promise true.
