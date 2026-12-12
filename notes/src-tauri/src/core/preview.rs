//! A link's preview: its title, description and picture, read from the page's
//! own `<meta>` tags. It only runs when the person asks for a preview of one
//! link; nothing is fetched while writing. The request carries no cookies and no
//! account, and the picture is shrunk to a small JPEG before it is kept.

use std::net::IpAddr;
use std::time::Duration;

use reqwest::Url;

const PAGE_LIMIT: usize = 1_000_000;
const IMAGE_LIMIT: usize = 3_000_000;

#[derive(Default, Debug, PartialEq)]
pub struct Meta {
    pub title: String,
    pub description: String,
    pub site: String,
    pub image: Option<String>,
}

/// Pages that live on this computer or its network are not previewed.
pub fn allowed(url: &Url) -> bool {
    if !matches!(url.scheme(), "http" | "https") {
        return false;
    }
    let Some(host) = url.host_str() else {
        return false;
    };
    let host = host.trim_start_matches('[').trim_end_matches(']');
    let lower = host.to_ascii_lowercase();
    if lower == "localhost" || lower.ends_with(".local") || lower.ends_with(".internal") {
        return false;
    }
    match host.parse::<IpAddr>() {
        Ok(IpAddr::V4(ip)) => {
            !(ip.is_loopback()
                || ip.is_private()
                || ip.is_link_local()
                || ip.is_unspecified()
                || ip.is_broadcast())
        }
        Ok(IpAddr::V6(ip)) => !(ip.is_loopback() || ip.is_unspecified() || (ip.segments()[0] & 0xfe00) == 0xfc00),
        Err(_) => true,
    }
}

fn decode(text: &str) -> String {
    let mut out = String::with_capacity(text.len());
    let mut rest = text;
    while let Some(at) = rest.find('&') {
        out.push_str(&rest[..at]);
        rest = &rest[at..];
        let Some(end) = rest.find(';').filter(|end| *end <= 10) else {
            out.push('&');
            rest = &rest[1..];
            continue;
        };
        let entity = &rest[1..end];
        let ch = match entity {
            "amp" => Some('&'),
            "lt" => Some('<'),
            "gt" => Some('>'),
            "quot" => Some('"'),
            "apos" => Some('\''),
            "nbsp" => Some(' '),
            _ => entity
                .strip_prefix('#')
                .and_then(|n| match n.strip_prefix(['x', 'X']) {
                    Some(hex) => u32::from_str_radix(hex, 16).ok(),
                    None => n.parse().ok(),
                })
                .and_then(char::from_u32),
        };
        match ch {
            Some(ch) => {
                out.push(ch);
                rest = &rest[end + 1..];
            }
            None => {
                out.push('&');
                rest = &rest[1..];
            }
        }
    }
    out.push_str(rest);

    out.split_whitespace().collect::<Vec<_>>().join(" ")
}

/// The attributes of one tag, names lower-cased.
fn attributes(tag: &str) -> Vec<(String, String)> {
    let mut out = Vec::new();
    let bytes = tag.as_bytes();
    let mut i = 0;
    while i < bytes.len() {
        while i < bytes.len() && (bytes[i].is_ascii_whitespace() || bytes[i] == b'/') {
            i += 1;
        }
        let start = i;
        while i < bytes.len() && !bytes[i].is_ascii_whitespace() && bytes[i] != b'=' && bytes[i] != b'/' {
            i += 1;
        }
        let name = tag[start..i].to_ascii_lowercase();
        while i < bytes.len() && bytes[i].is_ascii_whitespace() {
            i += 1;
        }
        let mut value = String::new();
        if i < bytes.len() && bytes[i] == b'=' {
            i += 1;
            while i < bytes.len() && bytes[i].is_ascii_whitespace() {
                i += 1;
            }
            if i < bytes.len() && (bytes[i] == b'"' || bytes[i] == b'\'') {
                let quote = bytes[i];
                i += 1;
                let from = i;
                while i < bytes.len() && bytes[i] != quote {
                    i += 1;
                }
                value = tag[from..i].to_owned();
                i += 1;
            } else {
                let from = i;
                while i < bytes.len() && !bytes[i].is_ascii_whitespace() {
                    i += 1;
                }
                value = tag[from..i].to_owned();
            }
        }
        if !name.is_empty() {
            out.push((name, value));
        }
    }

    out
}

/// Reads what a page says about itself. `base` turns a relative picture address into a full one.
pub fn parse(html: &str, base: &Url) -> Meta {
    let head_end = html
        .to_ascii_lowercase()
        .find("</head")
        .unwrap_or(html.len());
    let head = &html[..html.floor_char_boundary(head_end)];
    let lower = head.to_ascii_lowercase();

    let mut found: Vec<(String, String)> = Vec::new();
    let mut at = 0;
    while let Some(i) = lower[at..].find("<meta") {
        let from = at + i + 5;
        let Some(end) = lower[from..].find('>') else {
            break;
        };
        let attrs = attributes(&head[from..from + end]);
        let key = attrs
            .iter()
            .find(|(name, _)| name == "property" || name == "name")
            .map(|(_, v)| v.to_ascii_lowercase());
        let content = attrs.iter().find(|(name, _)| name == "content").map(|(_, v)| v.clone());
        if let (Some(key), Some(content)) = (key, content) {
            found.push((key, decode(&content)));
        }
        at = from + end;
    }
    let get = |keys: &[&str]| {
        keys.iter()
            .find_map(|key| found.iter().find(|(k, v)| k == key && !v.is_empty()).map(|(_, v)| v.clone()))
    };

    let title = get(&["og:title", "twitter:title"]).unwrap_or_else(|| {
        lower
            .find("<title")
            .and_then(|i| lower[i..].find('>').map(|gt| i + gt + 1))
            .and_then(|from| lower[from..].find("</title").map(|end| decode(&head[from..from + end])))
            .unwrap_or_default()
    });
    let image = get(&["og:image", "og:image:url", "twitter:image", "twitter:image:src"])
        .and_then(|src| base.join(&src).ok())
        .filter(allowed)
        .map(|url| url.to_string());

    Meta {
        title: title.chars().take(200).collect(),
        description: get(&["og:description", "twitter:description", "description"])
            .unwrap_or_default()
            .chars()
            .take(300)
            .collect(),
        site: get(&["og:site_name"]).unwrap_or_default().chars().take(80).collect(),
        image,
    }
}

async fn read_limited(mut response: reqwest::Response, limit: usize) -> Option<Vec<u8>> {
    let mut body = Vec::new();
    while let Ok(Some(chunk)) = response.chunk().await {
        body.extend_from_slice(&chunk);
        if body.len() > limit {
            return None;
        }
    }

    Some(body)
}

pub struct Fetched {
    pub meta: Meta,
    /// A small JPEG of the page's picture, when it has one that could be read.
    pub image: Option<Vec<u8>>,
}

/// Fetches one page and its picture. Errors are short sentences meant for the person.
pub async fn fetch(address: &str) -> Result<Fetched, String> {
    let url = Url::parse(address.trim()).map_err(|_| "That is not a web address.".to_owned())?;
    if !allowed(&url) {
        return Err("Only public web pages can be previewed.".into());
    }
    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(8))
        .redirect(reqwest::redirect::Policy::limited(5))
        .user_agent("Mozilla/5.0 (compatible; link preview)")
        .build()
        .map_err(|_| "The preview could not start.".to_owned())?;
    let response = client
        .get(url.clone())
        .header("Accept", "text/html,application/xhtml+xml")
        .send()
        .await
        .map_err(|_| "The site could not be reached.".to_owned())?;
    if !response.status().is_success() {
        return Err("The site did not open.".into());
    }
    let base = response.url().clone();
    if !allowed(&base) {
        return Err("Only public web pages can be previewed.".into());
    }
    let body = read_limited(response, PAGE_LIMIT)
        .await
        .ok_or_else(|| "The page is too big to preview.".to_owned())?;
    let mut meta = parse(&String::from_utf8_lossy(&body), &base);
    if meta.title.is_empty() && meta.description.is_empty() && meta.image.is_none() {
        return Err("The page has nothing to preview.".into());
    }
    if meta.site.is_empty() {
        meta.site = base.host_str().unwrap_or_default().trim_start_matches("www.").to_owned();
    }

    let image = match meta.image.as_deref().and_then(|src| Url::parse(src).ok()) {
        Some(src) => match client.get(src).send().await {
            Ok(response) if response.status().is_success() => {
                read_limited(response, IMAGE_LIMIT).await.and_then(|bytes| shrink(&bytes))
            }
            _ => None,
        },
        None => None,
    };

    Ok(Fetched { meta, image })
}

/// A picture as a JPEG no wider than 640 pixels.
fn shrink(bytes: &[u8]) -> Option<Vec<u8>> {
    let picture = image::load_from_memory(bytes).ok()?.thumbnail(640, 640).to_rgb8();
    let mut out = Vec::new();
    image::codecs::jpeg::JpegEncoder::new_with_quality(&mut out, 80)
        .encode_image(&picture)
        .ok()?;

    Some(out)
}

/// Downloads one picture from a public address (a picture pasted from a web page).
/// Same rules as a preview: public hosts only, a time limit and a size limit.
pub async fn download_image(address: &str) -> Result<Vec<u8>, String> {
    const PICTURE_LIMIT: usize = 25_000_000;
    let url = Url::parse(address.trim()).map_err(|_| "That is not a web address.".to_owned())?;
    if !allowed(&url) {
        return Err("Only public pictures can be copied.".into());
    }
    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(20))
        .redirect(reqwest::redirect::Policy::custom(|attempt| {
            if attempt.previous().len() >= 5 || !allowed(attempt.url()) {
                attempt.stop()
            } else {
                attempt.follow()
            }
        }))
        .user_agent("Mozilla/5.0 (compatible; picture copy)")
        .build()
        .map_err(|_| "The picture could not be fetched.".to_owned())?;
    let response = client
        .get(url)
        .header("Accept", "image/*")
        .send()
        .await
        .map_err(|_| "The picture could not be reached.".to_owned())?;
    if !response.status().is_success() {
        return Err("The picture did not open.".into());
    }
    read_limited(response, PICTURE_LIMIT)
        .await
        .ok_or_else(|| "The picture is too big.".to_owned())
}
