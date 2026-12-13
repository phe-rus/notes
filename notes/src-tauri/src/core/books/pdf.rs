//! PDF stays an original sealed asset. Page descriptors carry stable reading positions.
use super::{Chapter, ChapterSummary, Document, Entry, Licence};
use crate::{core::crypto::random_hex_id, error::Error};
use sha2::{Digest, Sha256};

pub const MAX_INPUT: usize = 100 * 1024 * 1024;

pub fn parse(
    bytes: &[u8],
    filename: &str,
    cancelled: &impl Fn() -> bool,
) -> Result<(Entry, Document), Error> {
    if bytes.len() > MAX_INPUT {
        return Err(Error::Preview(
            "PDF files must be 100 MB or smaller.".into(),
        ));
    }
    if cancelled() {
        return Err(Error::Cancelled);
    }
    let pdf = lopdf::Document::load_mem_with_options(
        bytes,
        lopdf::LoadOptions::with_max_decompressed_size(32 * 1024 * 1024),
    )
    .map_err(|_| {
        Error::Preview(
            "This PDF is damaged or password protected. Import an unprotected PDF.".into(),
        )
    })?;
    if pdf.is_encrypted() {
        return Err(Error::Preview(
            "Password protected PDFs are not supported.".into(),
        ));
    }
    let pages: Vec<_> = pdf.page_iter().take(10_001).collect();
    if pages.is_empty() || pages.len() > 10_000 {
        return Err(Error::Preview(
            "Import a PDF with between 1 and 10,000 pages.".into(),
        ));
    }
    let info = pdf
        .trailer
        .get(b"Info")
        .ok()
        .and_then(|v| v.as_reference().ok())
        .and_then(|id| pdf.get_dictionary(id).ok());
    let metadata = |key: &[u8]| {
        info.and_then(|d| d.get(key).ok())
            .and_then(|v| lopdf::decode_text_string(v).ok())
            .unwrap_or_default()
    };
    let name = filename
        .rsplit(['/', '\\'])
        .next()
        .unwrap_or("Imported PDF");
    let title = metadata(b"Title");
    let title = if title.trim().is_empty() {
        name.rsplit_once('.')
            .map_or(name, |(stem, _)| stem)
            .to_owned()
    } else {
        title
    };
    let mut chapters = Vec::with_capacity(pages.len());
    for page in 1..=pages.len() {
        if cancelled() {
            return Err(Error::Cancelled);
        }
        chapters.push(Chapter {
            id: random_hex_id()?,
            title: format!("Page {page}"),
            words: 0,
            blocks: vec![],
        });
    }
    let entry = Entry {
        id: random_hex_id()?,
        title,
        author: metadata(b"Author"),
        description: metadata(b"Subject"),
        language: String::new(),
        cover: None,
        format: "pdf".into(),
        social: None,
        origin: "import".into(),
        source_id: None,
        remote_id: None,
        canonical_url: None,
        licence: Licence::default(),
        sha256: Sha256::digest(bytes)
            .iter()
            .map(|b| format!("{b:02x}"))
            .collect(),
        added_at: crate::core::model::now(),
        chapters: chapters
            .iter()
            .map(|c| ChapterSummary {
                id: c.id.clone(),
                title: c.title.clone(),
                words: 0,
            })
            .collect(),
        words: 0,
        collections: vec![],
    };
    Ok((entry, Document { chapters }))
}
