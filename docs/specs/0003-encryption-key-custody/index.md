# 0003. Encryption and key custody

**Date**: 2026-12-02
**Status**: Proposed

## Summary

Every file in `.notes/` is sealed with `AES-256-GCM`, using a fresh key for each file that is derived from one random master key per notebook. The master key sits in the device keychain, so the app opens with no account, no passcode, and no setup, like Apple Notes. On Apple devices the key can also sync through iCloud Keychain, so a second Apple device opens the same notebook with no steps. Everywhere else, a 24 word recovery phrase (the master key written as words) opens a notebook on a new device. The phrase lives in Settings, never in your way. Only primitives that a browser can also run are used, so a future web client can open the same files.

## Requirements

**User stories**:
- As a notebook owner, I want to start writing the first time I open the app, with no account, passcode, or key screen, so that privacy never costs me a step.
- As a notebook owner, I want a copy of `.notes/` that someone else gets (a sync provider, a stolen backup) to be unreadable, so that my notes stay mine.
- As a notebook owner, I want to open my notebook on a new device without losing anything, using either my Apple devices or a recovery phrase, so that I am never locked out of my own notes.
- As a notebook owner, I want the app never to quietly start a new key over my existing notebook, so that a keychain problem cannot look like lost notes.
- As a notebook owner on a minimal Linux desktop, I want the key protected even without a system keychain, so that the notebook is not left open.

**Acceptance criteria** (the contract, each independently checkable):
- **AC-1 (no setup)**: On first launch with no notebook, the app creates the notebook, makes the master key, stores it in the keychain, and seals the first note without any prompt, account, network call, or recovery phrase screen.
- **AC-2 (unreadable copy)**: A copy of `.notes/` with no keychain item and no phrase reveals no title, text, folder name, kind, or attachment content. A test writes a notebook with marker strings and finds none of them in any file other than `notebook.json` and `keys.json`.
- **AC-3 (keys stay in custody)**: The master key exists only in the OS keychain (or the Linux passcode wrapped file) and in Rust memory. It is never in `.notes/`, the UI, logs, crash output, or the app config. Key bytes are zeroed when dropped, and their debug output is redacted.
- **AC-4 (tamper detection)**: Changing any byte of a sealed file, editing its header, moving a file into another note's folder, or cutting a blob short makes opening fail with a damaged file error for that file only. No partial plaintext is ever returned.
- **AC-5 (wrong key is not damage)**: Opening with an absent or wrong master key reports a locked or wrong key notebook and zero damaged files, using the key check in `keys.json`.
- **AC-6 (never mint over an existing notebook)**: When `notebook.json` exists but the key cannot be had (keychain locked, denied, or no item, or `keys.json` not yet arrived from sync), the app stops in a locked state offering Retry and Enter recovery phrase. It never generates a new key. Only a folder with no `notebook.json` gets a new key. A new notebook is created in this order: key into the keychain, then `keys.json`, then `notebook.json` last, so a crash midway leaves no half made notebook.
- **AC-7 (restore from phrase)**: A 24 word phrase restores the master key. A typo or unknown word is caught by the checksum before any file is touched. A valid phrase for another notebook fails the key check. A correct phrase opens the notebook and stores the key in this device's keychain.
- **AC-8 (portable primitives)**: Only `AES-256-GCM`, `HKDF-SHA-256`, and `HMAC-SHA-256` are used for files and names. A committed vector file is opened by both the Rust code and a WebCrypto script run with Bun.
- **AC-9 (a key per file)**: Each sealed file carries its own random salt and derives its own key. Sealing the same plaintext twice gives different bytes.
- **AC-10 (chunked blobs)**: Blob bodies use 64 KiB chunks with a counter nonce and a final chunk flag. Reordering, dropping, duplicating, or truncating chunks, including at a chunk boundary, fails to open.
- **AC-11 (notebook settings guard)**: A changed `trashRetentionDays`, `formatVersion`, `notebookId`, or `createdAt` in `notebook.json` is detected after unlock, the app uses safe defaults (30 day trash), and a warning is shown.
- **AC-12 (Linux without a keychain)**: With no Secret Service (detected on Linux only: storing the key fails because there is no D-Bus connection or no service, and any other keychain error is a retryable `KeychainUnavailable`), the app asks for a passcode of at least 10 characters at setup and at each launch. The key sits in a local `Argon2id` wrapped file, never in `.notes/`. A wrong passcode returns a typed error. After the 3rd failure in a launch, a growing delay applies. Nothing is ever wiped. A phrase restore on such a system ends in passcode setup, so a forgotten passcode is recoverable. On macOS and Windows a denied keychain at creation fails with Retry and never falls back to a passcode.
- **AC-13 (Apple key sync)**: On Apple targets the key item syncs through iCloud Keychain by default, and every Apple device also keeps a local only copy after it first reads the synced key. A Settings switch turns sync off by removing only the synced item, so other Apple devices keep opening, and the Settings text says what the switch does. If the build spike shows this cannot be done safely, the key stays local only and the gap is recorded.
- **AC-14 (quiet backup)**: There is no first run screen and no banner. After the first note is saved, one dismissible hint appears once. Dismissing it, or viewing the phrase, ends it for good. The phrase shows only on screen in Settings, Security behind an explicit reveal, and is never copied, saved to a file, or logged.
- **AC-15 (rotation reserved)**: Every file header carries a `keyId` that resolves through `keys.json`. Files sealed with an unknown `keyId` are reported as such, and the rotation procedure is written down.
- **AC-16 (index key)**: The search index key is derived from the master key, and the index can be rebuilt with only `.notes/` and the key.
- **AC-17 (offline)**: Every path in this feature works with no network.

## Decision

**Chosen option**: Option 1: A random master key held in the OS keychain, a fresh `AES-256-GCM` key per file through `HKDF-SHA-256`, and the recovery phrase as the master key written in words.

Notables seals every file with a per file key derived from one master key per notebook. The master key lives in the keychain with no passcode, syncs through iCloud Keychain on Apple devices, and can always be rebuilt from a 24 word phrase kept in Settings. Linux systems with no keychain use a passcode wrapped key file instead.

**Implementation skills**: none installed. The Agent Skill and MCP search was accepted but the registry search was blocked by a permission check, so it did not run (see Follow-up).

**Settled elsewhere, not reopened**: Rust owns all crypto and the UI never sees a key (spec 0001). The file header is `NTBL`, `envelopeVersion`, `fileKind`, `keyId`, and is authenticated as associated data (spec 0002). The index lives per device outside `.notes/` and is rebuildable (specs 0001 and 0002).

Reasoning and options: see [rationale.md](rationale.md).

## Feature design

**Data model sketch** (confirmed in the design conversation):

Secrets and where they live:

| Item | What it is | Lives where | Never |
|---|---|---|---|
| Master key (MK) | 32 random bytes from the OS random source, one per notebook | OS keychain: service `org.pherus.notables`, account `notebook:<notebookId>`. Linux without a Secret Service: the wrapped file below | In `.notes/`, the UI, logs, or app config |
| Apple local copy | The same 32 bytes as a second, local only keychain item (Apple targets only) | account `notebook:<notebookId>:local`, not synced | Synced |
| Recovery phrase | MK as 24 BIP39 English words (256 bit entropy plus 8 bit checksum). The BIP39 passphrase and seed step are not used. | Computed on demand | Stored anywhere |
| Derived keys | `HKDF-SHA-256(ikm = MK, salt = none, info = label, 0x00, notebookId)`, 32 bytes, labels `ntbl/v1/name`, `ntbl/v1/index`, `ntbl/v1/meta`, `ntbl/v1/verify` | Memory only, zeroed on drop | Stored |
| File key | `HKDF-SHA-256(ikm = MK, salt = the file's 16 byte salt, info = "ntbl/v1/file", 0x00, notebookId)` | Memory only, zeroed on drop | Reused for another file |

Files:

| File | Fields | Notes |
|---|---|---|
| `keys.json` (plain, in `.notes/`) | `keysVersion` 1, `notebookId`, `activeKeyId` 1, `keys[]` of `{keyId, alg: "A256GCM+HKDF-SHA256", verifier}`, `slots: []` (reserved, empty) | `verifier` = `HMAC-SHA-256(verify key, notebookId, keyId as u16 big endian)`, base64url. It tells a wrong key from damaged files. |
| Sealed body, fileKinds 1, 2, 4 (after the 0002 header) | `salt` 16 bytes, `nonce` 12 random bytes, `ciphertext`, `tag` 16 bytes | Written as `salt, nonce, ciphertext+tag` (the layout WebCrypto returns). AAD = the exact header bytes, then `notebookId` and the document id the file belongs to (for a tombstone, the id it buries), each written as a 2 byte big endian length followed by its UTF-8 bytes. |
| Sealed blob body, fileKind 3 | `salt` 16 bytes, then chunks. Each chunk is up to 65536 plaintext bytes plus a 16 byte tag. | Chunk nonce = 8 byte big endian chunk index, 3 zero bytes, 1 final flag byte (`0x01` on the last chunk only). The last chunk is whatever remains at the end of the file and may be full size. The encoder never writes an empty chunk, except for an empty file, which is one chunk holding only a tag. Same AAD as above. |
| `notebook.json` (plain) | adds `check` = base64url `HMAC-SHA-256(meta key, "formatVersion=…\nnotebookId=…\ncreatedAt=…\ntrashRetentionDays=…")` | Checked after unlock, over each field's text exactly as stored. A mismatch means safe defaults plus a warning. |
| `device-key-<notebookId>.json` (app config folder, never synced, Linux fallback only) | `version` 1, `kdf: {alg: "argon2id", m: 65536 KiB, t: 3, p: 1, salt}`, `nonce`, `wrapped` | `wrapped` = `AES-256-GCM(Argon2id(passcode, salt), MK)`, AAD = `"ntbl/v1/devicekey"` plus `notebookId`. Parameters live in the file so they can be raised later. |
| App config (per device) | `keyStore` (`keychain`, `passcode_file`, or `dev_file` in debug builds), `backupHint` (`pending` or `done`), `appleKeySync` (bool, Apple only) | Never holds a secret. |

Relationships: a Notebook has 1 master key and 1..N key ids (rotation reserved, only id 1 exists now). A Notebook has many sealed files, each pointing at one key id. A device holds 0 or 1 keychain item (or wrapped file) per notebook.

**State transitions** (the session, as `crypto_status` reports it):

```
NoNotebook ──create, keychain ok──────────────▶ Unlocked
NoNotebook ──create, Linux with no Secret Service──▶ NeedsPasscodeSetup ──setup_passcode──▶ Unlocked
NoNotebook ──create, keychain error on macOS or Windows──▶ Locked(KeychainUnavailable), nothing written
Existing notebook, on launch:
  key found and verifier ok ──▶ Unlocked
  keychain error ──▶ Locked(KeychainUnavailable) ──retry or phrase──▶ Unlocked
  no item for this notebook ──▶ Locked(KeyMissing) ──phrase──▶ Unlocked
  item found, verifier fails ──▶ Locked(WrongKey) ──phrase──▶ Unlocked
  device key file present ──▶ Locked(NeedsPasscode) ──unlock_with_passcode──▶ Unlocked
  notebook.json present, keys.json missing or unreadable ──▶ Locked(Syncing) ──retry as files arrive──▶ one of the states above
  phrase restore on Linux with no Secret Service ──▶ NeedsPasscodeSetup (key held in memory only) ──setup_passcode──▶ Unlocked
```

**API surface** (Tauri commands the UI may call; all run in the main window only, and none returns a key):

| Command | Key inputs | Key outputs | Auth | Key errors |
|---|---|---|---|---|
| `crypto_status` | none | `state`, `lockReason`, `keyStore`, `backupHint`, `appleKeySync` | none | none |
| `retry_keychain` | none | status | none | `KeychainUnavailable` |
| `restore_with_phrase` | `phrase`: string (req) | status (`NeedsPasscodeSetup` on Linux with no Secret Service, key held in memory only) | none | `InvalidPhrase` (word or checksum, with the bad word position when known), `WrongKey`, `NoNotebook` |
| `setup_passcode` | `passcode`: string (req) | status | state `NeedsPasscodeSetup` only | `WeakPasscode {min: 10}`, `KeychainUnavailable` is not an error here |
| `unlock_with_passcode` | `passcode`: string (req) | status | state `Locked(NeedsPasscode)` only | `WrongPasscode`, `TooSoon {retryAfterSecs}`, `NoKeyFile` |
| `reveal_recovery_phrase` | none | `words`: 24 strings | state `Unlocked` only | `Locked` |
| `dismiss_backup_hint` | none | ok | none | none |
| `set_apple_key_sync` | `enabled`: bool (req) | status | Apple only | `Unsupported`, `KeychainUnavailable` |

Rust internal surface (`core/crypto`, replaces the slice 1 `KeyProvider` and `Sealer` stand ins from specs 0001 and 0002):

| Function | Inputs | Outputs | Key errors |
|---|---|---|---|
| `Sealer::seal` | `kind`, `doc_id`, `plaintext` | file bytes (header excluded, body sealed) | `NoKey` |
| `Sealer::open` | `doc_id`, file bytes | `kind`, `plaintext` | `Damaged`, `UnknownKeyId`, `WrongKey` |
| `seal_blob`, `open_blob` | `doc_id`, a reader and a writer | bytes written | `Damaged`, `Truncated` |
| `name_hash` | plaintext state | 32 hex characters | none |
| `index_key` | none | 32 byte raw SQLCipher key | `NoKey` |
| `KeyStore::load`, `store`, `forget` | `notebookId` | MK | `Unavailable`, `Missing` |

**Value sourcing** (every value an action produces or displays, with its source):

| Action | Value produced / displayed | Source |
|---|---|---|
| Seal a file | `salt`, `nonce` | OS random source, 16 and 12 bytes, fresh per file |
| Seal a file | `keyId` in the header | `activeKeyId` in `keys.json` |
| Seal a file | AAD `docId` | the caller passes the id of the note or folder whose directory the file is written in |
| Seal a file | AAD `notebookId` | `notebook.json` |
| Open a file | which key to use | `keyId` in the header, resolved through `keys.json` |
| Name a snapshot | 32 hex characters | `HMAC-SHA-256(name key, plaintext state)`, cut to 32 hex characters |
| Create a notebook | `notebookId` | random 128 bit id from the OS random source, written in `notebook.json` by spec 0002 |
| `crypto_status` | `lockReason` | the keystore error mapped as in the state diagram, and `Syncing` when `notebook.json` exists and `keys.json` is missing or unreadable |
| AAD | `notebookId` and `docId` bytes | each as a 2 byte big endian length plus UTF-8 bytes, from `notebook.json` and the caller |
| Linux fallback | whether there is no Secret Service | the store attempt at creation fails with a D-Bus connection or no service error. Any other error is `KeychainUnavailable`. |
| Apple local copy | the local only item | written the first time the synced item is read successfully on that device |
| `crypto_status` | `keyStore` | app config, set when the notebook was created or restored on this device |
| Backup hint | when to show | `backupHint == pending` and at least one note exists (the UI knows the note count from the list it already has) |
| `unlock_with_passcode` | `retryAfterSecs` | failures counted in memory since launch: 0 for the first 3, then `min(5 * 2^(n-3), 300)` seconds. A restart resets it, and the wording says so. |
| Linux passcode wrap | KDF cost | `kdf` block inside the wrapped file |
| Recovery phrase | the 24 words | MK encoded with the BIP39 English list from the `bip39` crate |
| Apple key sync | whether synced | `appleKeySync` in app config, default true on Apple targets |
| Settings guard | safe retention | the constant 30 days in the app, used when `check` fails |

**Key invariants**:
- A file key is used for exactly one file and one seal.
- The master key and every derived key are held in a zeroing wrapper whose `Debug` and `Display` print nothing.
- A new master key is created only when no `notebook.json` exists in the folder.
- `open` never returns plaintext unless the tag verified.
- Nothing in `.notes/` other than `notebook.json` and `keys.json` carries readable user data, and neither holds a secret.
- Key material never crosses to the UI. Only the 24 words cross, only on explicit request, only when unlocked.
- Biometrics, if ever added, gate access to the key held in the keychain. They never hold or replace the key.

**Security model**: The defended threat is anyone who copies `.notes/` (a sync provider, a stolen backup, a lost drive) and anyone who edits files in it. They learn the format version, notebook id, creation date, file counts, sizes, and write times, and nothing else. Edited or forged files are detected. Accepted, because no design without a signed manifest can stop them: a provider that deletes a file or serves an older valid one. The CRDT merge in spec 0002 keeps an old file harmless, and a deletion is covered by the user's own backups. Not defended: malware running as the user on an unlocked session, since it can ask the keychain like the app does. On Linux, the Secret Service lets any program of the same user read an unlocked item, which is the same class. The webview holds note plaintext while a note is open, so release builds disable developer tools. Release builds also turn off core dumps. With iCloud Keychain sync on, Apple's end to end keychain also holds the key, which the Settings switch makes visible and reversible. An offline copy of the Linux wrapped file has no attempt limit, so its protection is the `Argon2id` cost and the passcode length. `reveal_recovery_phrase` can be called by any script running in the webview, so the webview loads only local app files, Tauri capabilities allow commands for the main window only, and developer tools are off in release. No regulated data scope (payments, health) is named.

**Configuration required**:
- `NOTABLES_DEV_KEY`: debug builds only. 64 hex characters, used as the master key when no keychain is wanted in development. Release builds ignore it and a test checks that.
- Apple targets: a signed app with the keychain entitlement, needed for iCloud Keychain sync (a prerequisite to confirm in the spike, task 10).
- Linux: a running Secret Service (GNOME Keyring or KWallet) for the keychain path. Check whether the chosen `keyring` backend needs `libdbus` at build time.

**Critical test scenarios** (each maps to an acceptance criterion):
- Happy path: first launch, write a note, quit, relaunch, the note is back, and a byte scan of `.notes/` finds none of the marker strings, verifies **AC-1, AC-2**
- Failure case: flip one byte in a file, swap two files between notes, cut a blob at a chunk boundary, and each fails to open with no partial output, verifies **AC-4, AC-10**
- Failure case: remove the keychain item for an existing notebook, the app ends in `Locked(KeyMissing)`, creates no key, and the phrase restores it, verifies **AC-5, AC-6, AC-7**
- Failure case: `notebook.json` present and `keys.json` missing, the app shows `Locked(Syncing)`, mints no key, and opens once `keys.json` arrives, verifies **AC-6**
- Failure case: change `trashRetentionDays` to 0 by hand, the app uses 30 days and warns, verifies **AC-11**
- Portability: a vector file made by Rust opens in a Bun WebCrypto script, and the reverse, verifies **AC-8**
- Linux: with no Secret Service, passcode setup, wrong passcode, delay after the 3rd failure, and a correct passcode, verifies **AC-12**
- Auth/permission: the UI cannot obtain key bytes from any command, and logs from a full run contain no key, phrase, passcode, or plaintext, verifies **AC-3, AC-14**

## Build plan

Order follows the project's Tracer Bullet approach: one sealed file makes the whole round trip first (key from keychain, seal, write, open), then each strand thickens. This feature is tagged GA, so tests and `/check verify` come after `/develop`, not only the build time self check.

1. Add `core/crypto`: the zeroing secret type, the master key, the `HKDF-SHA-256` helpers with the fixed labels, and committed test vectors, satisfies **AC-3, AC-8, AC-9**
2. Implement the `Sealer` for fileKinds 1, 2, and 4 with the AAD binding, and replace the slice 1 stand in from specs 0001 and 0002, satisfies **AC-2, AC-4, AC-9**
3. Add the Bun WebCrypto script that opens the Rust vectors and writes vectors Rust opens, satisfies **AC-8**
4. Tracer thread: the `KeyStore` on the OS keychain through `keyring`, create a notebook in the order key, then `keys.json` (key check), then `notebook.json` with its check written last, seal one note, relaunch and open it, satisfies **AC-1, AC-3, AC-5, AC-11**
5. Locked states including `Syncing` (keys.json not yet arrived): `crypto_status`, `retry_keychain`, and the rule that no key is minted over an existing notebook, with the typed UI contract, satisfies **AC-5, AC-6**
6. Recovery phrase: encode and decode, `restore_with_phrase`, `reveal_recovery_phrase`, `dismiss_backup_hint`, and the Settings, Security surface, satisfies **AC-7, AC-14**
7. Derive the index key and hook it to SQLCipher as a raw key, and prove a rebuild from `.notes/` and the key alone, satisfies **AC-16**
8. Blob sealing and opening in 64 KiB chunks with the final flag, and the truncation tests, satisfies **AC-10**
9. Linux fallback: detect no Secret Service by the store error rule, `setup_passcode`, the phrase restore that ends in passcode setup, `unlock_with_passcode`, the wrapped file, and the delay, satisfies **AC-12**
10. Spike then build Apple key sync: confirm a synchronizable item can be written (through `keyring` or a direct Security framework call) in a signed build, keep a local only copy on each Apple device, and add the Settings switch that removes only the synced item. If the spike fails, keep local only and record it, satisfies **AC-13**
11. Hardening: log redaction test, developer tools off and core dumps off in release, `NOTABLES_DEV_KEY` ignored in release, and the key never in app config, satisfies **AC-3, AC-14, AC-17**
12. Golden fixtures: a committed `.notes/` with a test key that later versions must still open, and the unknown `keyId` test, satisfies **AC-2, AC-15**

Pin exact versions in task 1 after checking the current releases (see Follow-up).

## Consequences

**Positive**:
- The app opens with no account, passcode, or key screen. Privacy costs the user nothing on a device they already use.
- One key and no second password to forget, so there is no Apple Notes style trap where old notes are tied to a forgotten password.
- Every primitive exists in WebCrypto, so a web client or a Worker based tool can handle the same files without extra libraries, and the Worker free plan CPU limit is not spent on crypto code.
- A key per file removes any nonce reuse risk, however many files a notebook grows to.
- Rotation, a passcode slot, and a pairing route can be added later without changing the file format.

**Negative / tradeoffs**:
- If the keychain is wiped and the user never saved the phrase, every note is lost. The one time hint and the Settings entry are the only mitigation, by your choice to keep the app quiet.
- With iCloud Keychain sync on, the key is also in the user's Apple account. Anyone who controls that account and the synced folder can read the notebook.
- Linux users with no Secret Service get a passcode prompt at each launch, which breaks the no sign in feel for them.
- A copied Linux wrapped file can be guessed at offline with no limit, so a short passcode is weak despite `Argon2id`.
- Per file keys cost 44 bytes per file (salt, nonce, tag) and one key derivation per open, which adds up for first open of a very large notebook.
- A rollback or deletion by a sync provider is not detected.
- Resetting a leaked phrase needs rotation, which is only reserved, not built.

**Neutral**:
- Spec 0002 names `BLAKE3` for snapshot file names and must change to `HMAC-SHA-256` (see Follow-up).
- Scope feature 10 (recovery phrase) now only builds the screens. The cryptography and the phrase format are fixed here.
- Specs 0001 and 0002 mention a passcode screen and a passkey slot. Neither is part of the normal path now.

## Follow-up

- [ ] Edit spec 0002: change the snapshot name hash from the BLAKE3 keyed hash to `HMAC-SHA-256` (first 32 hex characters), and point its "Seal and open" and "Passcode screen" rows at this spec. Recommended to do right after you confirm this spec.
- [ ] Before task 1, confirm current releases and pin them: `aes-gcm`, `hkdf`, `hmac`, `sha2`, `zeroize` (not checked in the landscape check), `argon2` (0.5.3 seen), `bip39` (2.2.2 seen, and its 24 word generate and decode calls were not verified), `keyring` (3.6.3 seen with a newer 4.x line, 4.1.3 yanked).
- [ ] Run the Agent Skill and MCP search yourself later for the crates in this spec (`aes-gcm`, `hkdf`, `argon2`, `bip39`, `keyring`, `zeroize`). It was accepted but the search command was blocked by a permission check, so nothing ran.
- [ ] Task 10 spike: confirm that the `keyring` crate, or a direct Security framework call, can write a synchronizable keychain item from a signed Tauri app, and what entitlements it needs. This could not be checked from documentation.
- [ ] Scope feature 10 (recovery phrase and new device restore) should be reworded to "screens only": its cryptography now lives here. Run `/scope` to update it.
- [ ] Scope feature 4 should link this spec and gain the build milestones above. Spec 0001's `KeyProvider` note and its Linux Secret Service worry are answered here.
- [ ] A later optional app lock (Touch ID, Windows Hello, or a passcode slot in `keys.json`) can gate the keychain key. It should come as a new decision, not by changing this format.
- [ ] A later per note extra lock like Apple's "Lock note" is a different feature with its own key. Apple Notes users complain it creates two kinds of notes and orphaned passwords, so design it carefully if it is ever wanted.
- [ ] Write the rotation procedure into the build notes in task 12: create a new key id, seal new files with it, reseal old files in the background, then retire the old id, and never delete a key id while a file still uses it.
- [ ] Decide in feature 11 whether blob chunk size should change after measuring. The format keeps 64 KiB because browser streaming handles it well.

## Rationale

Reasoning and options: see [rationale.md](rationale.md).
