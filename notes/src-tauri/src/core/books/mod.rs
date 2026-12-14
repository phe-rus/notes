//! Consumer library: sealed publications, never notebook artifacts.
pub mod credentials;
pub mod epub;
pub mod pdf;
pub mod sources;
mod text;
use crate::error::Error;
use serde::{Deserialize, Serialize};

#[derive(Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct Licence {
    pub statement: String,
    pub evidence_url: Option<String>,
    pub grant: Option<SignedGrant>,
}
#[derive(Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SignedGrant {
    pub payload: String,
    pub signature: String,
}
#[derive(Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Permissions {
    pub read: bool,
    pub copy_text: bool,
    pub export: bool,
    pub share_file: bool,
    pub share_link: bool,
    pub verified: bool,
}
#[derive(Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Entry {
    pub id: String,
    pub title: String,
    pub author: String,
    pub description: String,
    pub language: String,
    pub cover: Option<String>,
    pub format: String,
    #[serde(default)]
    pub social: Option<SocialLinks>,
    pub origin: String,
    pub source_id: Option<String>,
    pub remote_id: Option<String>,
    pub canonical_url: Option<String>,
    pub licence: Licence,
    pub sha256: String,
    pub added_at: u64,
    pub chapters: Vec<ChapterSummary>,
    pub words: usize,
    #[serde(default)]
    pub collections: Vec<String>,
}
#[derive(Clone, Serialize, Deserialize)]
pub struct ChapterSummary {
    pub id: String,
    pub title: String,
    pub words: usize,
}
#[derive(Clone, Serialize, Deserialize)]
pub struct Chapter {
    pub id: String,
    pub title: String,
    pub words: usize,
    pub blocks: Vec<serde_json::Value>,
}
#[derive(Clone, Serialize, Deserialize)]
pub struct Document {
    pub chapters: Vec<Chapter>,
}
#[derive(Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Source {
    pub id: String,
    pub name: String,
    pub kind: String,
    pub endpoint: Option<String>,
    pub enabled: bool,
    pub builtin: bool,
}
#[derive(Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Index {
    pub version: u32,
    pub entries: Vec<Entry>,
    pub sources: Vec<Source>,
}
impl Default for Index {
    fn default() -> Self {
        Self {
            version: 1,
            entries: vec![],
            sources: vec![
                Source {
                    id: "notables".into(),
                    name: "Notables".into(),
                    kind: "opds".into(),
                    endpoint: option_env!("NOTABLES_BOOKS_API").map(String::from),
                    enabled: true,
                    builtin: true,
                },
                default_archive(),
            ],
        }
    }
}
pub fn default_archive() -> Source {
    Source {
        id: "0000000000000000000000000000000a".into(),
        name: "Internet Archive".into(),
        kind: "archive".into(),
        endpoint: Some("https://archive.org".into()),
        enabled: true,
        builtin: true,
    }
}
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct VerifiedGrant {
    issuer: String,
    asset_sha256: String,
    publication_id: String,
    not_before: u64,
    expires_at: Option<u64>,
    actions: Vec<String>,
    licence_url: String,
    canonical_url: Option<String>,
}
impl Entry {
    pub fn permissions(&self) -> Permissions {
        use base64::{engine::general_purpose::URL_SAFE_NO_PAD, Engine};
        use ed25519_dalek::{Signature, Verifier, VerifyingKey};
        let verified = (|| -> Option<VerifiedGrant> {
            if self.source_id.as_deref() != Some("notables") {
                return None;
            }
            let pin = option_env!("NOTABLES_BOOKS_ISSUER_KEY")?;
            let key: [u8; 32] = URL_SAFE_NO_PAD.decode(pin).ok()?.try_into().ok()?;
            let signed = self.licence.grant.as_ref()?;
            let payload = URL_SAFE_NO_PAD.decode(&signed.payload).ok()?;
            let signature =
                Signature::from_slice(&URL_SAFE_NO_PAD.decode(&signed.signature).ok()?).ok()?;
            VerifyingKey::from_bytes(&key)
                .ok()?
                .verify(&payload, &signature)
                .ok()?;
            let grant: VerifiedGrant = serde_json::from_slice(&payload).ok()?;
            let now = crate::core::model::now();
            if grant.canonical_url != self.canonical_url
                || grant.issuer != "notables"
                || grant.asset_sha256 != self.sha256
                || Some(grant.publication_id.as_str()) != self.remote_id.as_deref()
                || grant.not_before > now
                || grant.expires_at.is_some_and(|v| v <= now)
                || !grant.licence_url.starts_with("https://")
            {
                return None;
            }
            Some(grant)
        })();
        let allowed = |action: &str| {
            verified
                .as_ref()
                .is_some_and(|g| g.actions.iter().any(|v| v == action))
        };
        Permissions {
            read: true,
            copy_text: allowed("copy-text"),
            export: allowed("export"),
            share_file: allowed("share-file"),
            share_link: allowed("share-link") && self.canonical_url.is_some(),
            verified: verified.is_some(),
        }
    }
    pub fn require_export(&self) -> Result<(), Error> {
        if !self.permissions().export {
            return Err(Error::Io(
                "This book has no verified licence permitting export.".into(),
            ));
        }
        Ok(())
    }
}

#[derive(Clone, Serialize, Deserialize, Default)]
pub struct SocialLinks {
    pub comments: Option<String>,
    pub like: Option<String>,
    pub report: Option<String>,
}
