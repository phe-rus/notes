# 0003. Rationale: encryption and key custody

## Context

> ⚠️ Premise note: the scope says keys live in the device keychain with no sign in, while specs 0001 and 0002 mention a passcode screen, an attempt limit, and a passkey slot. Those pull in different directions, and a passcode in the normal path would break "no account, no sign in". This spec keeps the keychain as the normal path and reduces the passcode to a Linux fallback only. A separate, quieter path (Apple key sync plus a recovery phrase in Settings) covers new devices.

Notables is a private notebook for one person, with no account, on Linux, macOS, and Windows. The notebook is a folder, `.notes/`, that the person may place on a synced path. Whoever runs that sync, or steals a backup, gets every file. The scope asks that a copied folder cannot be read without the key, that keys live in the device keychain, and that the app works offline with no sign in.

The forces that shaped this decision:
- **Zero friction.** You asked that encryption feel seamless, like Apple Notes, with no password, no setup, and no phrase to save. Privacy must not cost a step.
- **No account, no server.** Nothing can hold a key for the user or reset it, so a lost key is a lost notebook unless there is a second path.
- **Sync tools are dumb.** Files are copied whole, in any order, by tools that know nothing about keys. Names and sizes leak, and files can be deleted or rolled back by the provider.
- **A web future.** The deferred web client runs in the browser, and Workers must never hold keys. Every primitive must therefore exist in WebCrypto, and the Workers free plan has a tight CPU limit, so no crypto library should run there.
- **Three desktop systems.** Keychains differ: macOS Keychain, Windows Credential Manager, and the Linux Secret Service, which minimal desktops lack.
- **A file format that outlives versions.** Specs 0002 reserved a `keyId`, a `Sealer`, and `keys.json`, so this decision fixes bytes that are hard to change once notes exist.

Without a decision, feature 6 (the first note) would invent its own key handling, and every later feature (sync, attachments, history) would build on it.

## Options considered

### Option 1: A random master key in the OS keychain, a key per file from HKDF, `AES-256-GCM`, the phrase as the key in words

One random 256 bit master key per notebook sits in the keychain. Each file is sealed with its own key derived from the master key and a random salt. The recovery phrase is the master key encoded as 24 words. Apple devices can sync the key item through iCloud Keychain. Linux without a keychain uses a passcode wrapped local file.

**Pros**:
- No setup and no prompt on a device already in use.
- One secret, with no second password to forget.
- Every primitive runs in WebCrypto, so a browser client works with no extra library.
- Per file keys remove the random nonce collision limit of `AES-GCM`.
- Format room for rotation, passcode slots, and pairing is already there.

**Cons**:
- Losing the keychain without a saved phrase loses everything.
- The key leaves the device when Apple sync is on.
- Linux without a Secret Service needs a passcode prompt.

### Option 2: A key derived from a passcode with `Argon2id`, asked for at launch

The user picks a passcode. The key is derived from it each time. The keychain only caches the result.

**Pros**:
- The user holds the secret, with no keychain dependency, and it works the same on every system.
- A new device needs only the passcode.

**Cons**:
- A sign in step on every launch, which you said you do not want.
- Weak passcodes are the real weakness, and an offline copy has no attempt limit.
- A forgotten passcode loses everything, the Apple Notes complaint.

### Option 3: Apple Notes style, ordinary notes plain and an optional lock per note

Notes are stored unlocked by default. A user opts in to lock a note with a separate password.

**Pros**:
- Familiar, and the user chooses what is protected.
- Few notes hold a password to forget.

**Cons**:
- Most notes would be readable from a copied folder, which fails the scope's done when.
- Two kinds of notes, and the forgotten password and orphaned old notes problems Apple users report.

### Option 4: Lean on full disk encryption and the sync provider's own encryption

Write plain files and trust the disk and cloud layers.

**Pros**:
- No crypto code, no key custody, nothing to lose.

**Cons**:
- A copied folder, a backup, or a provider with access reads everything. This does not meet the scope at all.

### Cipher choice inside Option 1

| Cipher | Pros | Cons |
|---|---|---|
| `AES-256-GCM` with a fresh HKDF key per file (chosen) | Native in WebCrypto, runs outside the Workers free CPU budget, per file keys remove the nonce limit | A little more per file work for the key derivation |
| `XChaCha20-Poly1305` | A 24 byte nonce is safe by itself, strong Rust support | Not in WebCrypto, so a browser or Worker needs a JS library that spends CPU |
| `AES-256-GCM` with random 12 byte nonces and one key | Simplest | Random nonces have a safe limit per key, which a long lived notebook could approach |

## Rationale

Option 1 is chosen because it is the only one that satisfies the scope's three conditions together (an unreadable copy, keys in the keychain, and no sign in) while keeping a way back when a keychain is lost. Option 4 fails the first condition. Option 3 fails it for most notes. Option 2 fails the third and repeats the complaint people have about Apple Notes.

The engineer asked for encryption that disappears into the product, and for the cipher to suit Cloudflare Workers on the free plan. Both point the same way. `AES-GCM` and `HKDF` are native in WebCrypto, so no JavaScript crypto library has to run on a Worker or in a browser, and a fresh key per file turns the one known weakness of `AES-GCM` (random nonce reuse over many messages) into a non issue. Spec 0002 already used a keyed hash for snapshot names, so the same reasoning moves that from `BLAKE3` to `HMAC-SHA-256`.

Making the recovery phrase the master key written in words, and not a separate wrapped key, removes a file, a secret, and a way for two things to disagree. Changing the phrase means rotating the key, and rotation is reserved by `keyId`. The runner up, a separate recovery key, would let the phrase change without resealing, and is the first thing to revisit if rotation proves common.

The engineer first accepted a persistent reminder to save the phrase, then rejected it after seeing it as the kind of step they avoid in most apps. The spec follows the later, firmer stance: no first run step and no banner, one dismissible hint, and everything else in Settings. This accepts a real risk (a wiped keychain with no saved phrase loses everything), and the spec says so plainly in Consequences. Apple key sync narrows that risk on Apple devices without any user step, which is the closest honest match to how Apple Notes feels.

The Linux passcode stays, even though it adds a prompt, because the alternative is a plain key file readable by any program of the same user. It is limited to systems with no Secret Service. The runner up was a plain key file with a warning.

## What Apple Notes teaches (evidence)

How it works (from Apple's security guide): ordinary notes sync through iCloud under the user's Apple Account. Locked notes are an opt in per note, using a separate Notes password or the device passcode. A key derived from the passphrase with `PBKDF2` and `SHA-256` seals each locked note and its attachments with `AES-GCM`. Apple cannot help if the password is forgotten. A locked session closes after 3 minutes in the background on iOS (8 on macOS).

Complaints seen in Apple Community threads:
- A forgotten Notes password means the locked notes are gone for good.
- Resetting the password only applies to new notes, so old notes stay tied to the old password.
- Face ID is a shortcut, not the key. It stops working after updates or device changes and then asks for a password the user forgot.
- Notes end up on different passwords, which is confusing.
- Protection is opt in per note, so most notes are not covered unless the user remembers to lock them.

What this spec does with it: everything is always sealed, with no per note choice. There is one key and no second password. A `keyId` keeps old notes readable after any later rotation. Biometrics may only ever gate the keychain key and never replace it (an invariant). The recovery path is a phrase, not a password the user must invent and remember.

## Landscape check (run 2026-12-02, versions as seen, to pin at build time)

| Crate | Seen | Note |
|---|---|---|
| `chacha20poly1305` | 0.11.0 exists, docs.rs "latest" still showed 0.10.1 | The 0.10 and 0.11 APIs differ. Not used by this spec. |
| `keyring` | 3.6.3, and a 4.x line (4.2.0 seen, 4.1.3 yanked) | 4.x is a wrapper over `keyring-core` and per store crates. 3.6.x chosen: `apple-native`, `windows-native`, `sync-secret-service`. |
| `argon2` | 0.5.3 | Pure Rust, minimum Rust 1.65. |
| `bip39` | 2.2.2 | Supports 24 words. Its generate and decode method names were not verified. |
| `aes-gcm`, `hkdf`, `hmac`, `sha2`, `zeroize` | not checked | Pin after checking. |

crates.io itself was not reachable, so versions come from docs.rs search results and need a recheck.

## References

**Project sources** (verifiable, in this repo):
- `docs/scope/scope.md`, feature 4 (Encryption and key custody) and its done when
- Spec 0001, the Tauri and Rust core split, the `KeyProvider` stand in, and the Linux Secret Service worry
- Spec 0002, the `NTBL` header, `keyId`, the `Sealer` trait, `keys.json`, and the keyed snapshot hash

**Practices and standards**:
- `AEAD` (authenticated encryption) with associated data bound to the header, notebook, and document
- `HKDF` (RFC 5869) for a key per purpose and per file
- A per file random salt, so a nonce never repeats under one key
- A chunked, final flagged stream format for large files, so truncation is caught
- `Argon2id` (RFC 9106) for passcode derived keys
- BIP39 for a checksummed, human writable encoding of 256 bits
- Secrets zeroed on drop and redacted from logs

**Links** (web verified in the landscape check):
- Apple, Secure features in the Notes app: https://support.apple.com/guide/security/sec1782bcab1/web
- Apple Community, forgotten Notes password thread: https://discussions.apple.com/thread/253775970
- keyring 3.6.3 README: https://docs.rs/crate/keyring/3.6.3/source/README.md
- argon2 crate: https://docs.rs/crate/argon2/latest
- bip39 crate: https://docs.rs/crate/bip39/latest
- chacha20poly1305 crate (considered, not chosen): https://docs.rs/crate/chacha20poly1305/latest
