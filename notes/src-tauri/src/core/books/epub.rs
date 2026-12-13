use crate::{
    core::{
        books::{Chapter, ChapterSummary, Document, Entry, Licence},
        crypto::random_hex_id,
    },
    error::Error,
};
use base64::{engine::general_purpose::STANDARD, Engine};
use serde_json::json;
use sha2::{Digest, Sha256};
use std::{
    collections::HashMap,
    io::{Cursor, Read},
    path::Component,
};
pub const MAX_INPUT: usize = 300 * 1024 * 1024;
fn failure(message: &str) -> Error {
    Error::Preview(message.into())
}
fn path(base: &str, href: &str) -> Result<String, Error> {
    let href = href.split('#').next().unwrap_or("");
    let decoded = percent_encoding::percent_decode_str(href)
        .decode_utf8()
        .map_err(|_| failure("Invalid book resource path."))?;
    if decoded.contains(['\\', ':', '\0']) || decoded.starts_with('/') {
        return Err(failure("Unsafe book resource path."));
    }
    let mut parts: Vec<&str> = base
        .rsplit_once('/')
        .map(|(p, _)| p.split('/').collect())
        .unwrap_or_default();
    for part in decoded.split('/') {
        match part {
            "" | "." => {}
            ".." => {
                if parts.pop().is_none() {
                    return Err(failure("Book resource leaves its archive."));
                }
            }
            _ => parts.push(part),
        }
    }
    Ok(parts.join("/"))
}
fn read(
    zip: &mut zip::ZipArchive<Cursor<&[u8]>>,
    name: &str,
    limit: u64,
) -> Result<Vec<u8>, Error> {
    let file = zip
        .by_name(name)
        .map_err(|_| failure("A book resource is missing."))?;
    if file.size() > limit {
        return Err(Error::TooLarge);
    }
    let mut bytes = Vec::new();
    file.take(limit + 1).read_to_end(&mut bytes)?;
    if bytes.len() as u64 > limit {
        return Err(Error::TooLarge);
    }
    Ok(bytes)
}
fn xml(bytes: &[u8]) -> Result<roxmltree::Document<'_>, Error> {
    let text = std::str::from_utf8(bytes).map_err(|_| failure("Book XML must use UTF-8."))?;
    roxmltree::Document::parse(text)
        .map_err(|_| failure("The book contains damaged or unsafe XML."))
}
fn text(node: roxmltree::Node<'_, '_>, name: &str) -> String {
    node.descendants()
        .find(|n| n.is_element() && n.tag_name().name() == name)
        .and_then(|n| n.text())
        .unwrap_or("")
        .trim()
        .to_owned()
}
fn image(zip: &mut zip::ZipArchive<Cursor<&[u8]>>, name: &str) -> Option<String> {
    let bytes = read(zip, name, 5_000_000).ok()?;
    let (w, h) = image::ImageReader::new(Cursor::new(&bytes))
        .with_guessed_format()
        .ok()?
        .into_dimensions()
        .ok()?;
    if u64::from(w) * u64::from(h) > 16_000_000 {
        return None;
    }
    let mime = crate::core::images::sniff(&bytes)?;
    let (bytes, mime) = crate::core::images::compress(bytes, mime).ok()?;
    Some(format!("data:{mime};base64,{}", STANDARD.encode(bytes)))
}
fn runs(node: dom_query::NodeRef<'_>, flags: u8, out: &mut Vec<serde_json::Value>) {
    if node.is_text() {
        let value = node.text();
        let mut text = String::new();
        let mut whitespace = false;
        for c in value.chars() {
            if c.is_whitespace() {
                if !whitespace {
                    text.push(' ');
                }
                whitespace = true;
            } else {
                text.push(c);
                whitespace = false;
            }
        }
        if !text.is_empty() {
            out.push(json!({"text":text,"bold":flags&1!=0,"italic":flags&2!=0,"underline":flags&4!=0,"code":flags&8!=0}));
        }
        return;
    }
    let name = node.node_name().map(|v| v.to_string()).unwrap_or_default();
    let flags = flags
        | match name.as_str() {
            "strong" | "b" => 1,
            "em" | "i" => 2,
            "u" => 4,
            "code" => 8,
            _ => 0,
        };
    for child in node.children() {
        runs(child, flags, out);
    }
}
pub fn parse(bytes: &[u8], filename: &str) -> Result<(Entry, Document), Error> {
    parse_cancellable(bytes, filename, &|| false)
}
pub fn parse_cancellable(
    bytes: &[u8],
    filename: &str,
    cancelled: &impl Fn() -> bool,
) -> Result<(Entry, Document), Error> {
    if cancelled() {
        return Err(Error::Cancelled);
    }
    if bytes.len() > MAX_INPUT {
        return Err(Error::TooLarge);
    }
    if bytes.starts_with(b"%PDF-") || filename.to_ascii_lowercase().ends_with(".pdf") {
        return super::pdf::parse(bytes, filename, cancelled);
    }
    let id = random_hex_id()?;
    let hash = Sha256::digest(bytes)
        .iter()
        .map(|b| format!("{b:02x}"))
        .collect::<String>();
    if !filename.to_ascii_lowercase().ends_with(".epub") && !bytes.starts_with(b"PK\x03\x04") {
        if !["txt", "md"]
            .iter()
            .any(|e| filename.to_ascii_lowercase().ends_with(&format!(".{e}")))
            && !filename.starts_with("content://")
        {
            return Err(failure("Import EPUB, PDF, Markdown or plain text. Protected books and other formats are not supported yet."));
        }
        let value =
            std::str::from_utf8(bytes).map_err(|_| failure("This text file is not UTF-8."))?;
        let value = value
            .trim_start_matches('\u{feff}')
            .replace("\r\n", "\n")
            .replace('\r', "\n");
        if value.contains('\0') || value.starts_with("%PDF-") || value.trim().is_empty() {
            return Err(failure("This file contains no supported readable text."));
        }
        let filename = if filename.starts_with("content://") {
            "Imported text"
        } else {
            filename.rsplit(['/', '\\']).next().unwrap_or(filename)
        };
        let markdown = filename.to_ascii_lowercase().ends_with(".md");
        let blocks = super::text::blocks(&value, markdown, cancelled)?;
        let words = value.split_whitespace().count();
        let chapter = Chapter {
            id: random_hex_id()?,
            title: filename.to_owned(),
            words,
            blocks,
        };
        let entry = Entry {
            id,
            title: filename
                .rsplit_once('.')
                .map_or(filename, |(s, _)| s)
                .into(),
            author: String::new(),
            description: String::new(),
            language: String::new(),
            cover: None,
            format: if markdown { "markdown" } else { "text" }.into(),
            social: None,
            origin: "import".into(),
            source_id: None,
            remote_id: None,
            canonical_url: None,
            licence: Licence::default(),
            sha256: hash,
            added_at: crate::core::model::now(),
            chapters: vec![ChapterSummary {
                id: chapter.id.clone(),
                title: chapter.title.clone(),
                words,
            }],
            words,
            collections: vec![],
        };
        return Ok((
            entry,
            Document {
                chapters: vec![chapter],
            },
        ));
    }
    let mut zip = zip::ZipArchive::new(Cursor::new(bytes))
        .map_err(|_| failure("This is not a readable EPUB file."))?;
    if zip.len() > 20_000 {
        return Err(Error::TooLarge);
    }
    let mut total = 0u64;
    for i in 0..zip.len() {
        if cancelled() {
            return Err(Error::Cancelled);
        }
        let f = zip
            .by_index(i)
            .map_err(|_| failure("Encrypted or damaged EPUB files cannot be imported."))?;
        if f.enclosed_name().is_none()
            || std::path::Path::new(f.name())
                .components()
                .any(|c| matches!(c, Component::ParentDir))
            || f.name().contains('\\')
            || f.is_symlink()
        {
            return Err(failure("Unsafe archive path."));
        }
        total = total.checked_add(f.size()).ok_or(Error::TooLarge)?;
        if total > 1_500_000_000 || f.size() > f.compressed_size().max(1).saturating_mul(200) {
            return Err(Error::TooLarge);
        }
    }
    if read(&mut zip, "mimetype", 100)? != b"application/epub+zip" {
        return Err(failure("The EPUB media type is invalid."));
    }
    if let Ok(encryption) = zip.by_name("META-INF/encryption.xml") {
        if encryption.size() > 0 {
            return Err(failure(
                "This EPUB uses encrypted resources. Use its authorised reading service.",
            ));
        }
    }
    let container = read(&mut zip, "META-INF/container.xml", 1_000_000)?;
    let container = xml(&container)?;
    let opf = container
        .descendants()
        .find_map(|n| n.attribute("full-path"))
        .ok_or_else(|| failure("The EPUB has no package document."))?;
    let opf = path("", opf)?;
    let package = read(&mut zip, &opf, 4_000_000)?;
    let package = xml(&package)?;
    let root = package.root_element();
    let manifest: HashMap<String, (String, String)> = root
        .descendants()
        .filter(|n| n.is_element() && n.tag_name().name() == "item")
        .filter_map(|n| {
            Some((
                n.attribute("id")?.to_owned(),
                (
                    n.attribute("href")?.to_owned(),
                    n.attribute("media-type").unwrap_or("").to_owned(),
                ),
            ))
        })
        .collect();
    let cover_id = root
        .descendants()
        .find(|n| n.attribute("name") == Some("cover"))
        .and_then(|n| n.attribute("content"))
        .map(String::from)
        .or_else(|| {
            root.descendants()
                .find(|n| {
                    n.attribute("properties")
                        .is_some_and(|v| v.split_whitespace().any(|p| p == "cover-image"))
                })
                .and_then(|n| n.attribute("id"))
                .map(String::from)
        });
    let cover = cover_id
        .as_ref()
        .and_then(|id| manifest.get(id))
        .and_then(|(href, _)| path(&opf, href).ok())
        .and_then(|p| image(&mut zip, &p));
    let mut chapters = vec![];
    let mut image_budget = 12usize;
    let mut block_count = 0usize;
    for n in root.descendants().filter(|n| {
        n.is_element() && n.tag_name().name() == "itemref" && n.attribute("linear") != Some("no")
    }) {
        if cancelled() {
            return Err(Error::Cancelled);
        }
        let Some((href, mime)) = n.attribute("idref").and_then(|id| manifest.get(id)) else {
            return Err(failure(
                "The EPUB reading order references a missing document.",
            ));
        };
        if !mime.contains("html") {
            continue;
        }
        let resource = path(&opf, href)?;
        let html = read(&mut zip, &resource, 16_000_000)?;
        let html = String::from_utf8(html).map_err(|_| failure("A chapter is not UTF-8."))?;
        if html.to_ascii_lowercase().contains("<!entity") {
            return Err(failure("XML entity declarations are not allowed."));
        }
        let doc = dom_query::Document::from(html.as_str());
        doc.select("script,style,iframe,object,embed,form,nav")
            .remove();
        let title = doc
            .select("body h1,body h2,body h3")
            .first()
            .text()
            .trim()
            .to_owned();
        let title = if title.is_empty() {
            format!("Section {}", chapters.len() + 1)
        } else {
            title
        };
        let mut blocks = vec![];
        for el in doc
            .select(
                "body h1,body h2,body h3,body p,body li,body blockquote,body pre,body hr,body img",
            )
            .iter()
        {
            if cancelled() {
                return Err(Error::Cancelled);
            }
            if el.is("img") {
                if image_budget > 0 {
                    if let Some(src) = el
                        .attr("src")
                        .and_then(|v| path(&resource, &v).ok())
                        .and_then(|p| image(&mut zip, &p))
                    {
                        blocks.push(json!({"kind":"image","runs":[],"image":src,"alt":el.attr_or("alt","").to_string()}));
                        image_budget -= 1;
                    }
                }
                continue;
            }
            if el.is("li p,blockquote p") {
                continue;
            }
            let content = el.text().split_whitespace().collect::<Vec<_>>().join(" ");
            if content.is_empty() && !el.is("hr") {
                continue;
            }
            let kind = if el.is("h1") {
                "h1"
            } else if el.is("h2") {
                "h2"
            } else if el.is("h3") {
                "h3"
            } else if el.is("li") {
                "li"
            } else if el.is("blockquote") {
                "quote"
            } else if el.is("hr") {
                "hr"
            } else {
                "p"
            };
            let mut inline = vec![];
            for node in el.nodes() {
                runs(*node, 0, &mut inline);
            }
            blocks.push(json!({"kind":kind,"runs":inline}));
            block_count += 1;
            if block_count > 200_000 {
                return Err(Error::TooLarge);
            }
        }
        if blocks.is_empty() {
            continue;
        }
        let words = blocks
            .iter()
            .flat_map(|b| b["runs"].as_array().into_iter().flatten())
            .filter_map(|r| r["text"].as_str())
            .map(|v| v.split_whitespace().count())
            .sum();
        let chapter_id = Sha256::digest(format!("{hash}:{resource}"))
            .iter()
            .map(|b| format!("{b:02x}"))
            .collect::<String>()[..32]
            .to_owned();
        chapters.push(Chapter {
            id: chapter_id,
            title,
            words,
            blocks,
        });
    }
    if chapters.is_empty() {
        return Err(failure(
            "No supported reading content was found in this EPUB.",
        ));
    }
    let entry = Entry {
        social: None,
        id,
        title: text(root, "title"),
        author: text(root, "creator"),
        description: text(root, "description"),
        language: text(root, "language"),
        cover,
        format: "epub".into(),
        origin: "import".into(),
        source_id: None,
        remote_id: None,
        canonical_url: None,
        licence: Licence {
            statement: text(root, "rights"),
            ..Default::default()
        },
        sha256: hash,
        added_at: crate::core::model::now(),
        words: chapters.iter().map(|c| c.words).sum(),
        chapters: chapters
            .iter()
            .map(|c| ChapterSummary {
                id: c.id.clone(),
                title: c.title.clone(),
                words: c.words,
            })
            .collect(),
        collections: vec![],
    };
    Ok((entry, Document { chapters }))
}
