//! The lock on sensitive notes and locked folders: a passcode (digits) or a password, kept on
//! this device as an Argon2id hash. It is a gate in front of what is hidden, not the key that
//! seals it, so it never stands between a person and their notebook if they forget it: the
//! recovery words still open everything.

use std::path::Path;
use std::sync::Mutex;
use std::time::{Duration, Instant};

use argon2::{Algorithm, Argon2, Params, Version};
use base64::{Engine, engine::general_purpose::URL_SAFE_NO_PAD};
use serde::{Deserialize, Serialize};

use crate::core::crypto::random;
use crate::error::Error;

const FILE: &str = "lock.json";

#[derive(Serialize, Deserialize)]
struct LockFile {
    /// "passcode" or "password".
    kind: String,
    salt: String,
    hash: String,
}

#[derive(Serialize)]
pub struct LockState {
    /// `None` when nothing is locked by a secret yet.
    pub kind: Option<String>,
}

#[derive(Serialize)]
pub struct Attempt {
    pub ok: bool,
    /// Seconds to wait before another try, after several wrong ones.
    pub wait: u64,
}

fn digest(secret: &str, salt: &[u8]) -> Result<[u8; 32], Error> {
    // Cheap enough to answer at once, dear enough to slow down guessing a 4 to 8 digit code.
    let params = Params::new(19 * 1024, 2, 1, Some(32)).map_err(|_| Error::Seal)?;
    let mut out = [0u8; 32];
    Argon2::new(Algorithm::Argon2id, Version::V0x13, params)
        .hash_password_into(secret.as_bytes(), salt, &mut out)
        .map_err(|_| Error::Seal)?;

    Ok(out)
}

fn read(dir: &Path) -> Option<LockFile> {
    serde_json::from_slice(&std::fs::read(dir.join(FILE)).ok()?).ok()
}

pub fn state(dir: &Path) -> LockState {
    LockState {
        kind: read(dir).map(|file| file.kind),
    }
}

fn valid(kind: &str, secret: &str) -> bool {
    match kind {
        "passcode" => (4..=8).contains(&secret.len()) && secret.bytes().all(|b| b.is_ascii_digit()),
        "password" => secret.chars().count() >= 6,
        _ => false,
    }
}

fn matches(file: &LockFile, secret: &str) -> bool {
    let (Ok(salt), Ok(want)) = (
        URL_SAFE_NO_PAD.decode(&file.salt),
        URL_SAFE_NO_PAD.decode(&file.hash),
    ) else {
        return false;
    };
    let Ok(got) = digest(secret, &salt) else {
        return false;
    };

    // Every byte is compared, so the time taken says nothing about how close a guess was.
    got.len() == want.len() && got.iter().zip(&want).fold(0u8, |a, (x, y)| a | (x ^ y)) == 0
}

/// Wrong tries in a row, and when the next one is allowed.
static FAILS: Mutex<(u32, Option<Instant>)> = Mutex::new((0, None));

pub fn attempt(dir: &Path, secret: &str) -> Attempt {
    let Some(file) = read(dir) else {
        return Attempt { ok: true, wait: 0 };
    };
    let mut fails = FAILS.lock().unwrap_or_else(|p| p.into_inner());
    if let Some(until) = fails.1 {
        let now = Instant::now();
        if until > now {
            return Attempt {
                ok: false,
                wait: (until - now).as_secs() + 1,
            };
        }
    }
    if matches(&file, secret) {
        *fails = (0, None);

        return Attempt { ok: true, wait: 0 };
    }
    fails.0 += 1;
    // Five wrong tries are free; then 5, 10, 20 ... seconds, at most five minutes.
    let wait = if fails.0 >= 5 {
        (5u64 << (fails.0 - 5).min(6)).min(300)
    } else {
        0
    };
    fails.1 = (wait > 0).then(|| Instant::now() + Duration::from_secs(wait));

    Attempt { ok: false, wait }
}

/// Sets or changes the lock. When one exists, `current` must open it.
pub fn set(dir: &Path, kind: &str, secret: &str, current: Option<&str>) -> Result<(), Error> {
    if !valid(kind, secret) {
        return Err(Error::Io("that is too short for a lock".into()));
    }
    if read(dir).is_some() && !current.is_some_and(|c| attempt(dir, c).ok) {
        return Err(Error::WrongKey);
    }
    let salt = random::<16>()?;
    let file = LockFile {
        kind: kind.into(),
        salt: URL_SAFE_NO_PAD.encode(salt),
        hash: URL_SAFE_NO_PAD.encode(digest(secret, &salt)?),
    };
    std::fs::create_dir_all(dir).map_err(|e| Error::Io(e.to_string()))?;
    std::fs::write(
        dir.join(FILE),
        serde_json::to_vec(&file).map_err(|e| Error::Io(e.to_string()))?,
    )
    .map_err(|e| Error::Io(e.to_string()))
}

pub fn clear(dir: &Path, secret: &str) -> Result<(), Error> {
    if read(dir).is_none() {
        return Ok(());
    }
    if !attempt(dir, secret).ok {
        return Err(Error::WrongKey);
    }
    std::fs::remove_file(dir.join(FILE)).map_err(|e| Error::Io(e.to_string()))
}
