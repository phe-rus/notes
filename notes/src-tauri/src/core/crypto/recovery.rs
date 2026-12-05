//! Recovery (spec 0003): five random words that unwrap the master key from a
//! slot in `notebook.json`, and the advanced 24 word phrase, which is the master
//! key itself written in BIP39 English words. Neither is ever stored: the words
//! exist on screen once, and the slot holds only the wrapped key.

use aes_gcm::aead::{Aead, KeyInit, Payload};
use aes_gcm::{Aes256Gcm, Nonce};
use argon2::{Algorithm, Argon2, Params, Version};
use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use base64::Engine;
use bip39::{Language, Mnemonic};
use serde::{Deserialize, Serialize};
use zeroize::Zeroize;

use crate::core::crypto::{random, MasterKey, NONCE_LEN, SALT_LEN};
use crate::error::Error;

/// The 7776 word EFF Large Wordlist for Passphrases, (c) Electronic Frontier
/// Foundation, CC BY 3.0 US (https://www.eff.org/dice): five words are about 64.6 bits.
const LIST: &str = include_str!("wordlist.txt");
pub const WORD_COUNT: usize = 5;
const WORDS_IN_LIST: u32 = 7776;
const AAD_LABEL: &[u8] = b"ntbl/v1/recovery";

/// The cost of one guess (spec 0003 target: 256 MiB, 3 passes). It is stored in
/// the slot, so it can be raised later without breaking old slots.
const M_COST_KIB: u32 = 256 * 1024;
const T_COST: u32 = 3;
const P_COST: u32 = 1;
/// A slot asking for more memory than this is treated as damaged, not obeyed.
const MAX_M_COST_KIB: u32 = 1024 * 1024;

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Kdf {
    pub alg: String,
    pub m: u32,
    pub t: u32,
    pub p: u32,
    /// Base64url.
    pub salt: String,
}

/// `{type: "recovery", kdf, nonce, wrapped}` as it sits in `notebook.json`.
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Slot {
    #[serde(rename = "type")]
    pub kind: String,
    pub kdf: Kdf,
    pub nonce: String,
    pub wrapped: String,
}

fn list() -> Vec<&'static str> {
    LIST.lines().filter(|line| !line.is_empty()).collect()
}

/// Five words drawn evenly: a random 16 bit number is thrown away when it falls
/// in the uneven tail, so no word is likelier than another.
pub fn generate_words() -> Result<Vec<String>, Error> {
    let list = list();
    let limit = (65536 / WORDS_IN_LIST) * WORDS_IN_LIST;
    let mut words = Vec::with_capacity(WORD_COUNT);
    while words.len() < WORD_COUNT {
        let draw = u32::from(u16::from_be_bytes(random::<2>()?));
        if draw < limit {
            words.push(list[(draw % WORDS_IN_LIST) as usize].to_owned());
        }
    }

    Ok(words)
}

fn aad(notebook_id: &str) -> Vec<u8> {
    let mut aad = AAD_LABEL.to_vec();
    aad.extend_from_slice(notebook_id.as_bytes());

    aad
}

/// `Argon2id(words, salt)`: the key that wraps the master key.
fn wrapping_key(words: &[String], kdf: &Kdf) -> Result<[u8; 32], Error> {
    if kdf.alg != "argon2id" || kdf.m > MAX_M_COST_KIB {
        return Err(Error::Damaged);
    }
    let salt = URL_SAFE_NO_PAD
        .decode(&kdf.salt)
        .map_err(|_| Error::Damaged)?;
    let params = Params::new(kdf.m, kdf.t, kdf.p, Some(32)).map_err(|_| Error::Damaged)?;
    let mut phrase = words.join(" ").into_bytes();
    let mut key = [0u8; 32];
    let result = Argon2::new(Algorithm::Argon2id, Version::V0x13, params)
        .hash_password_into(&phrase, &salt, &mut key);
    phrase.zeroize();
    result.map_err(|_| Error::Damaged)?;

    Ok(key)
}

/// Wraps the master key under the words, with a fresh salt and nonce.
pub fn wrap(key: &MasterKey, notebook_id: &str, words: &[String]) -> Result<Slot, Error> {
    let kdf = Kdf {
        alg: "argon2id".into(),
        m: M_COST_KIB,
        t: T_COST,
        p: P_COST,
        salt: URL_SAFE_NO_PAD.encode(random::<SALT_LEN>()?),
    };
    let nonce = random::<NONCE_LEN>()?;
    let mut wrapping = wrapping_key(words, &kdf)?;
    let cipher = Aes256Gcm::new_from_slice(&wrapping).expect("32 byte key");
    wrapping.zeroize();
    let wrapped = cipher
        .encrypt(
            &Nonce::from(nonce),
            Payload {
                msg: key.as_bytes(),
                aad: &aad(notebook_id),
            },
        )
        .map_err(|_| Error::Seal)?;

    Ok(Slot {
        kind: "recovery".into(),
        kdf,
        nonce: URL_SAFE_NO_PAD.encode(nonce),
        wrapped: URL_SAFE_NO_PAD.encode(wrapped),
    })
}

/// The master key out of a slot, or `WrongPhrase`: other words, another
/// notebook's slot and a changed byte all fail the same way.
pub fn unwrap(slot: &Slot, notebook_id: &str, words: &[String]) -> Result<MasterKey, Error> {
    let nonce = URL_SAFE_NO_PAD
        .decode(&slot.nonce)
        .map_err(|_| Error::Damaged)?;
    let wrapped = URL_SAFE_NO_PAD
        .decode(&slot.wrapped)
        .map_err(|_| Error::Damaged)?;
    let mut wrapping = wrapping_key(words, &slot.kdf)?;
    let cipher = Aes256Gcm::new_from_slice(&wrapping).expect("32 byte key");
    wrapping.zeroize();
    let mut plain = cipher
        .decrypt(
            &Nonce::try_from(nonce.as_slice()).map_err(|_| Error::Damaged)?,
            Payload {
                msg: &wrapped,
                aad: &aad(notebook_id),
            },
        )
        .map_err(|_| Error::WrongPhrase)?;
    let key = <[u8; 32]>::try_from(plain.as_slice()).map(MasterKey::from_bytes);
    plain.zeroize();

    key.map_err(|_| Error::WrongPhrase)
}

/// What was typed: five words for the slot, or 24 that are the key.
pub enum Phrase {
    Five(Vec<String>),
    TwentyFour(MasterKey),
}

/// Reads typed words. A word that is not on the list, and a 24 word phrase with
/// a bad checksum, are caught here, before any file is touched. The error says
/// which word (counted from 1) when it can.
pub fn parse_phrase(text: &str) -> Result<Phrase, Error> {
    let words: Vec<String> = text
        .split(|c: char| c.is_whitespace() || c == ',')
        .filter(|word| !word.is_empty())
        .map(str::to_lowercase)
        .collect();
    match words.len() {
        WORD_COUNT => {
            let list = list();
            if let Some(bad) = words.iter().position(|word| !list.contains(&word.as_str())) {
                return Err(Error::InvalidPhrase(Some(bad + 1)));
            }

            Ok(Phrase::Five(words))
        }
        24 => {
            let mnemonic = Mnemonic::parse_in_normalized(Language::English, &words.join(" "))
                .map_err(|error| match error {
                    bip39::Error::UnknownWord(at) => Error::InvalidPhrase(Some(at + 1)),
                    _ => Error::InvalidPhrase(None),
                })?;
            let mut entropy = mnemonic.to_entropy();
            let key = <[u8; 32]>::try_from(entropy.as_slice()).map(MasterKey::from_bytes);
            entropy.zeroize();

            key.map(Phrase::TwentyFour)
                .map_err(|_| Error::InvalidPhrase(None))
        }
        _ => Err(Error::InvalidPhrase(None)),
    }
}

/// The master key as 24 BIP39 English words. Computed when asked, never kept.
pub fn to_words24(key: &MasterKey) -> Result<Vec<String>, Error> {
    let mnemonic = Mnemonic::from_entropy(key.as_bytes()).map_err(|_| Error::Seal)?;

    Ok(mnemonic.words().map(str::to_owned).collect())
}
