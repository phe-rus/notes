//! Seals for invoices and receipts. A seal is a signed summary of a document
//! (issuer, number, client, total and a hash of what is written on it). The
//! signing key lives on this device, so only this device can issue a seal
//! that carries its issuer ID; anyone can check one with the public key that
//! travels inside it. Encoded as `summary.signature.public key`, base64url.

use crate::error::Error;
use base64::{Engine, engine::general_purpose::URL_SAFE_NO_PAD as B64};
use ed25519_dalek::{Signer, SigningKey};
use serde::Serialize;
use sha2::{Digest, Sha256};
use std::path::Path;

const DOMAIN: &str = "notables-seal-v1:";
const CROCKFORD: &[u8; 32] = b"0123456789ABCDEFGHJKMNPQRSTVWXYZ";

#[derive(Serialize)]
pub struct Sealed {
    /// The text inside the QR code.
    pub seal: String,
    /// Fingerprint of this device's signing key, e.g. 7F3A-91C2-K8QZ-M2PD.
    pub issuer_id: String,
    /// Short code to type in, e.g. 7KQ2-MX9D.
    pub check_code: String,
    /// Side length of the QR code in modules.
    pub modules: usize,
    /// The QR code as one SVG path of unit squares.
    pub path: String,
}

fn crockford(bytes: &[u8]) -> String {
    let (mut bits, mut value, mut out) = (0u32, 0u32, String::new());
    for byte in bytes {
        value = ((value << 8) | *byte as u32) & 0xffff;
        bits += 8;
        while bits >= 5 {
            out.push(CROCKFORD[((value >> (bits - 5)) & 31) as usize] as char);
            bits -= 5;
        }
    }
    out
}

fn grouped(text: &str) -> String {
    text.as_bytes()
        .chunks(4)
        .map(|c| String::from_utf8_lossy(c).into_owned())
        .collect::<Vec<_>>()
        .join("-")
}

fn key(config_dir: &Path) -> Result<SigningKey, Error> {
    let file = config_dir.join("seal.key");
    if let Ok(bytes) = std::fs::read(&file) {
        if let Ok(seed) = <[u8; 32]>::try_from(bytes.as_slice()) {
            return Ok(SigningKey::from_bytes(&seed));
        }
    }
    let mut seed = [0u8; 32];
    getrandom::fill(&mut seed).map_err(|_| Error::Random)?;
    std::fs::create_dir_all(config_dir)?;
    std::fs::write(&file, seed)?;
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        std::fs::set_permissions(&file, std::fs::Permissions::from_mode(0o600))?;
    }
    Ok(SigningKey::from_bytes(&seed))
}

/// `summary` is the JSON the seal states; `contents` is everything written on
/// the document, hashed so any later edit breaks the match.
pub fn seal(config_dir: &Path, summary: &str, contents: &str) -> Result<Sealed, Error> {
    let key = key(config_dir)?;
    let hash = B64.encode(&Sha256::digest(contents.as_bytes())[..16]);
    let mut value: serde_json::Value =
        serde_json::from_str(summary).map_err(|e| Error::Io(e.to_string()))?;
    value["hash"] = hash.into();
    let summary = B64.encode(value.to_string());
    let signature = key.sign(format!("{DOMAIN}{summary}").as_bytes());
    let public = key.verifying_key();
    let seal = format!(
        "NTSEAL1:{summary}.{}.{}",
        B64.encode(signature.to_bytes()),
        B64.encode(public.to_bytes())
    );
    let issuer_id = grouped(&crockford(&Sha256::digest(public.to_bytes())[..10]));
    let check_code = grouped(&crockford(
        &Sha256::digest(format!("check:{seal}").as_bytes())[..5],
    ));
    let code = qrcode::QrCode::with_error_correction_level(seal.as_bytes(), qrcode::EcLevel::M)
        .map_err(|e| Error::Io(e.to_string()))?;
    let modules = code.width();
    let mut path = String::new();
    for (i, color) in code.to_colors().into_iter().enumerate() {
        if color == qrcode::Color::Dark {
            path.push_str(&format!("M{} {}h1v1h-1z", i % modules, i / modules));
        }
    }
    Ok(Sealed {
        seal,
        issuer_id,
        check_code,
        modules,
        path,
    })
}

#[derive(Serialize)]
pub struct Checked {
    /// The signature is good for what the seal says.
    pub valid: bool,
    pub issuer_id: String,
    /// Signed by this device's key.
    pub mine: bool,
    pub check_code: String,
    /// What the seal states (kind, number, date, total, hash).
    pub summary: serde_json::Value,
}

/// Reads a seal back (the text a QR scan gives) and checks its signature.
pub fn check(config_dir: &Path, text: &str) -> Option<Checked> {
    use ed25519_dalek::{Signature, Verifier, VerifyingKey};
    let body = text.trim().strip_prefix("NTSEAL1:")?;
    let mut parts = body.split('.');
    let (summary, sig, public) = (parts.next()?, parts.next()?, parts.next()?);
    if parts.next().is_some() {
        return None;
    }
    let public: [u8; 32] = B64.decode(public).ok()?.try_into().ok()?;
    let sig: [u8; 64] = B64.decode(sig).ok()?.try_into().ok()?;
    let key = VerifyingKey::from_bytes(&public).ok()?;
    let value: serde_json::Value = serde_json::from_slice(&B64.decode(summary).ok()?).ok()?;
    let valid = key
        .verify(
            format!("{DOMAIN}{summary}").as_bytes(),
            &Signature::from_bytes(&sig),
        )
        .is_ok();
    let mine = std::fs::read(config_dir.join("seal.key"))
        .ok()
        .and_then(|b| <[u8; 32]>::try_from(b.as_slice()).ok())
        .map(|seed| SigningKey::from_bytes(&seed).verifying_key().to_bytes() == public)
        .unwrap_or(false);
    Some(Checked {
        valid,
        issuer_id: grouped(&crockford(&Sha256::digest(public)[..10])),
        mine,
        check_code: grouped(&crockford(
            &Sha256::digest(format!("check:{}", text.trim()).as_bytes())[..5],
        )),
        summary: value,
    })
}
