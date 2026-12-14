use super::{Licence, Source};
use crate::error::Error;
use reqwest::Url;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::time::Duration;
#[derive(Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BookMetadata {
    pub genres: Vec<String>,
    pub language: String,
    pub publisher: String,
    pub published: String,
    pub pages: Option<u64>,
}
impl Default for BookMetadata {
    fn default() -> Self {
        Self {
            genres: vec![],
            language: String::new(),
            publisher: String::new(),
            published: String::new(),
            pages: None,
        }
    }
}
#[derive(Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Item {
    #[serde(default)]
    pub metadata: BookMetadata,
    #[serde(default)]
    pub social: Option<super::SocialLinks>,
    pub remote_id: String,
    pub title: String,
    pub author: String,
    pub description: String,
    pub canonical_url: Option<String>,
    pub download_url: Option<String>,
    #[serde(default)]
    pub pdf_download_url: Option<String>,
    pub preview_url: Option<String>,
    #[serde(default)]
    pub cover_url: Option<String>,
    pub licence: Licence,
    #[serde(default)]
    pub formats: Vec<String>,
}
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Page {
    pub items: Vec<Item>,
    pub next: Option<String>,
    pub remote_search: bool,
}
pub fn url(value: &str) -> Result<Url, Error> {
    let url =
        Url::parse(value).map_err(|_| Error::Preview("Enter a valid catalogue URL.".into()))?;
    let debug_local =
        cfg!(debug_assertions) && url.scheme() == "http" && url.host_str() == Some("127.0.0.1");
    if (!crate::core::preview::allowed(&url) || url.scheme() != "https") && !debug_local {
        return Err(Error::Preview(
            "Use a public HTTPS catalogue address.".into(),
        ));
    }
    if !url.username().is_empty() || url.password().is_some() {
        return Err(Error::Preview(
            "Keep credentials out of catalogue URLs.".into(),
        ));
    }
    Ok(url)
}
pub async fn fetch(
    value: &str,
    token: Option<&str>,
    auth_origin: Option<&str>,
    limit: usize,
) -> Result<Vec<u8>, Error> {
    let target = url(value)?;
    let origin = target.origin().ascii_serialization();
    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(30))
        .user_agent("Notables/0.2 Books reader")
        .redirect(reqwest::redirect::Policy::custom(|attempt| {
            if attempt.previous().len() > 5 || url(attempt.url().as_str()).is_err() {
                attempt.error("Unsafe redirect")
            } else {
                attempt.follow()
            }
        }))
        .build()
        .map_err(|e| Error::Preview(e.to_string()))?;
    let mut request = client.get(target);
    if auth_origin == Some(origin.as_str()) {
        if let Some(token) = token {
            request = request.bearer_auth(token);
        }
    }
    let mut response = request
        .send()
        .await
        .map_err(|_| Error::Preview("The book source could not be reached.".into()))?;
    if !response.status().is_success() {
        return Err(Error::Preview(format!(
            "The source returned HTTP {}.",
            response.status().as_u16()
        )));
    }
    if response.content_length().is_some_and(|n| n > limit as u64) {
        return Err(Error::TooLarge);
    }
    let mut bytes = Vec::new();
    while let Some(chunk) = response
        .chunk()
        .await
        .map_err(|_| Error::Preview("The source download was interrupted.".into()))?
    {
        if bytes.len() + chunk.len() > limit {
            return Err(Error::TooLarge);
        }
        bytes.extend_from_slice(&chunk);
    }
    Ok(bytes)
}
fn relation(link: &Value, rel: &str) -> bool {
    link["rel"].as_str() == Some(rel)
        || link["rel"]
            .as_array()
            .is_some_and(|a| a.iter().any(|v| v.as_str() == Some(rel)))
}
fn link(base: &Url, links: &[Value], rel: &str) -> Option<String> {
    links
        .iter()
        .find(|l| relation(l, rel))
        .and_then(|l| l["href"].as_str())
        .and_then(|v| base.join(v).ok())
        .filter(|v| url(v.as_str()).is_ok())
        .map(|v| v.to_string())
}
pub async fn search(
    source: &Source,
    query: &str,
    page: Option<&str>,
    token: Option<&str>,
    category: Option<&str>,
    publication_type: Option<&str>,
) -> Result<Page, Error> {
    if !source.enabled {
        return Err(Error::Preview("This source is disabled.".into()));
    }
    let endpoint = source.endpoint.as_deref().ok_or_else(|| {
        Error::Preview(
            "The Notables catalogue is not connected yet. Add another source or import a book."
                .into(),
        )
    })?;
    let base = url(endpoint)?;
    let origin = base.origin().ascii_serialization();
    if source.kind == "archive" {
        let mut address = Url::parse("https://archive.org/advancedsearch.php").unwrap();
        let escaped = query.trim().replace('\\', "\\\\").replace('"', "\\\"");
        let terms = query
            .split_whitespace()
            .map(|term| format!("\"{}\"", term.replace('\\', "\\\\").replace('"', "\\\"")))
            .collect::<Vec<_>>()
            .join(" AND ");
        let search = if let Some(category) = category {
            let subject = category.replace('\\', "\\\\").replace('"', "\\\"");
            let kind = match publication_type.unwrap_or("fiction") {
                "fiction" => "(subject:fiction OR subject:novels OR subject:comics OR subject:manga OR subject:manhwa OR subject:manhua OR subject:\"light novels\" OR subject:\"fan fiction\" OR subject:fanfiction)",
                "novels" => "(subject:fiction OR subject:novels) AND NOT (subject:comics OR subject:manga OR subject:\"light novels\" OR subject:\"fan fiction\")",
                "light-novels" => "(subject:\"light novels\" OR subject:\"light novel\")",
                "comics" => "(subject:comics OR subject:\"graphic novels\")",
                "manga" => "subject:manga",
                "manhwa" => "subject:manhwa",
                "manhua" => "subject:manhua",
                "fan-fiction" => "(subject:\"fan fiction\" OR subject:fanfiction)",
                _ => return Err(Error::Preview("Unknown publication type.".into())),
            };
            let aliases = match category {
                "Science fiction" => {
                    "(subject:\"science fiction\" OR subject:\"sci-fi\")".to_owned()
                }
                "Detective and mystery stories" => {
                    "(subject:mystery OR subject:detective)".to_owned()
                }
                "Love stories" => "(subject:romance OR subject:\"love stories\")".to_owned(),
                _ => format!("subject:\"{subject}\""),
            };
            format!("({kind}) AND ({aliases})")
        } else if terms.is_empty() {
            "collection:gutenberg".to_owned()
        } else {
            format!("(title:({terms}) OR creator:({terms}) OR identifier:\"{escaped}\")")
        };
        address
            .query_pairs_mut()
            .append_pair("q", &format!("mediatype:texts AND ({search})"))
            .append_pair("fl[]", "identifier")
            .append_pair("fl[]", "title")
            .append_pair("fl[]", "creator")
            .append_pair("rows", if category.is_some() { "92" } else { "18" })
            .append_pair(
                "page",
                page.filter(|v| v.chars().all(|c| c.is_ascii_digit()))
                    .unwrap_or("1"),
            )
            .append_pair("output", "json");
        let bytes = fetch(address.as_str(), None, None, 2_000_000).await?;
        let data: Value = serde_json::from_slice(&bytes)
            .map_err(|_| Error::Preview("The Archive returned an unreadable catalogue.".into()))?;
        let items = data["response"]["docs"]
            .as_array()
            .into_iter()
            .flatten()
            .filter_map(|v| {
                let id = v["identifier"].as_str()?;
                Some(Item {
                    metadata: BookMetadata::default(),
                    social: None,
                    formats: vec![],
                    remote_id: id.into(),
                    title: v["title"].as_str().unwrap_or(id).into(),
                    author: v["creator"]
                        .as_str()
                        .map(String::from)
                        .or_else(|| {
                            v["creator"].as_array().map(|a| {
                                a.iter()
                                    .filter_map(Value::as_str)
                                    .collect::<Vec<_>>()
                                    .join(", ")
                            })
                        })
                        .unwrap_or_default(),
                    description:
                        "Open the source record to check availability and licence evidence.".into(),
                    canonical_url: Some(format!("https://archive.org/details/{id}")),
                    download_url: None,
                    pdf_download_url: None,
                    preview_url: None,
                    cover_url: Some(format!("https://archive.org/services/img/{id}")),
                    licence: Licence::default(),
                })
            })
            .collect();
        let page_num = page.and_then(|v| v.parse::<usize>().ok()).unwrap_or(1);
        let rows = if category.is_some() { 92 } else { 18 };
        let next = if page_num * rows < data["response"]["numFound"].as_u64().unwrap_or(0) as usize
        {
            Some((page_num + 1).to_string())
        } else {
            None
        };
        return Ok(Page {
            items,
            next,
            remote_search: true,
        });
    }
    let initial = page.unwrap_or(endpoint);
    let address = url(initial)?;
    let bytes = fetch(address.as_str(), token, Some(&origin), 2_000_000).await?;
    let mut data: Value = serde_json::from_slice(&bytes)
        .map_err(|_| Error::Preview("This source must provide an OPDS 2 JSON catalogue.".into()))?;
    let links = data["links"].as_array().cloned().unwrap_or_default();
    let mut actual = address.clone();
    let mut remote_search = false;
    if page.is_none() && !query.is_empty() {
        if let Some(template) = links
            .iter()
            .find(|l| relation(l, "search"))
            .and_then(|l| l["href"].as_str())
        {
            let encoded: String =
                percent_encoding::utf8_percent_encode(query, percent_encoding::NON_ALPHANUMERIC)
                    .to_string();
            let template = template
                .replace("{searchTerms}", &encoded)
                .replace("{query}", &encoded)
                .replace("{?query}", &format!("?query={encoded}"));
            actual = address
                .join(&template)
                .map_err(|_| Error::Preview("Invalid source search link.".into()))?;
            let bytes = fetch(actual.as_str(), token, Some(&origin), 2_000_000).await?;
            data = serde_json::from_slice(&bytes)
                .map_err(|_| Error::Preview("Unreadable search results.".into()))?;
            remote_search = true;
        }
    }
    let mut publications = data["publications"].as_array().cloned().unwrap_or_default();
    if let Some(groups) = data["groups"].as_array() {
        for group in groups {
            if let Some(p) = group["publications"].as_array() {
                publications.extend(p.iter().cloned());
            }
        }
    }
    if !data.is_object()
        || (!data.get("publications").is_some()
            && !data.get("navigation").is_some()
            && !data.get("groups").is_some())
    {
        return Err(Error::Preview(
            "This URL is not an OPDS 2 catalogue.".into(),
        ));
    }
    let items = publications
        .into_iter()
        .take(100)
        .filter_map(|p| {
            let metadata = &p["metadata"];
            if let Some(category) = category {
                let subjects = metadata["subject"]
                    .as_array()
                    .map(|subjects| {
                        subjects
                            .iter()
                            .filter_map(|subject| {
                                subject.as_str().or_else(|| subject["name"].as_str())
                            })
                            .map(str::to_lowercase)
                            .collect::<Vec<_>>()
                            .join(" ")
                    })
                    .unwrap_or_default();
                let genre_matches = match category {
                    "Science fiction" => {
                        subjects.contains("science fiction") || subjects.contains("sci-fi")
                    }
                    "Detective and mystery stories" => {
                        subjects.contains("mystery") || subjects.contains("detective")
                    }
                    "Love stories" => {
                        subjects.contains("romance") || subjects.contains("love stories")
                    }
                    "Humor" => {
                        subjects.contains("humor")
                            || subjects.contains("humour")
                            || subjects.contains("comedy")
                    }
                    value => subjects.contains(&value.to_lowercase()),
                };
                let type_matches = match publication_type.unwrap_or("fiction") {
                    "fiction" => ["fiction", "novel", "comic", "manga", "manhwa", "manhua"]
                        .iter()
                        .any(|kind| subjects.contains(kind)),
                    "novels" => {
                        (subjects.contains("fiction") || subjects.contains("novel"))
                            && ![
                                "light novel",
                                "comic",
                                "manga",
                                "manhwa",
                                "manhua",
                                "fan fiction",
                                "fanfiction",
                            ]
                            .iter()
                            .any(|kind| subjects.contains(kind))
                    }
                    "light-novels" => subjects.contains("light novel"),
                    "comics" => subjects.contains("comic") || subjects.contains("graphic novel"),
                    "manga" => subjects.contains("manga"),
                    "manhwa" => subjects.contains("manhwa"),
                    "manhua" => subjects.contains("manhua"),
                    "fan-fiction" => {
                        subjects.contains("fan fiction") || subjects.contains("fanfiction")
                    }
                    _ => false,
                };
                if !genre_matches || !type_matches {
                    return None;
                }
            }
            let title = metadata["title"].as_str()?.to_owned();
            let author = metadata["author"]
                .as_str()
                .map(String::from)
                .or_else(|| {
                    metadata["author"].as_array().map(|a| {
                        a.iter()
                            .filter_map(|v| v.as_str().or_else(|| v["name"].as_str()))
                            .collect::<Vec<_>>()
                            .join(", ")
                    })
                })
                .or_else(|| metadata["author"]["name"].as_str().map(String::from))
                .unwrap_or_default();
            if !remote_search
                && !query.is_empty()
                && !format!("{title} {author}")
                    .to_lowercase()
                    .contains(&query.to_lowercase())
            {
                return None;
            }
            let links = p["links"].as_array().cloned().unwrap_or_default();
            let download = links
                .iter()
                .find(|l| {
                    l["type"].as_str() == Some("application/epub+zip")
                        && relation(l, "http://opds-spec.org/acquisition/open-access")
                })
                .and_then(|l| l["href"].as_str())
                .and_then(|v| actual.join(v).ok())
                .map(|v| v.to_string());
            let canonical = link(&actual, &links, "alternate");
            let remote_id = metadata["identifier"]
                .as_str()
                .map(String::from)
                .or_else(|| link(&actual, &links, "self"))
                .or_else(|| download.clone())?;
            Some(Item {
                metadata: BookMetadata {
                    genres: metadata_strings(&metadata["subject"]),
                    language: metadata_text(&metadata["language"]),
                    publisher: metadata_strings(&metadata["publisher"]).join(", "),
                    published: metadata_text(&metadata["published"]),
                    pages: metadata["numberOfPages"].as_u64(),
                },
                formats: links
                    .iter()
                    .filter_map(|l| match l["type"].as_str() {
                        Some("application/epub+zip") => Some("EPUB".into()),
                        Some("application/pdf") => Some("PDF".into()),
                        _ => None,
                    })
                    .collect(),
                social: serde_json::from_value(p["notables:social"].clone()).ok(),
                remote_id,
                title,
                author,
                description: metadata["description"].as_str().unwrap_or("").into(),
                canonical_url: canonical,
                download_url: download,
                pdf_download_url: links
                    .iter()
                    .find(|l| {
                        l["type"] == "application/pdf"
                            && relation(l, "http://opds-spec.org/acquisition/open-access")
                    })
                    .and_then(|l| l["href"].as_str())
                    .and_then(|v| actual.join(v).ok())
                    .map(|v| v.to_string()),
                preview_url: link(&actual, &links, "http://opds-spec.org/acquisition/sample"),
                cover_url: p["images"]
                    .as_array()
                    .into_iter()
                    .flatten()
                    .filter_map(|image| image["href"].as_str())
                    .filter_map(|href| actual.join(href).ok())
                    .find(|address| url(address.as_str()).is_ok())
                    .map(|address| address.to_string()),
                licence: Licence {
                    statement: metadata["rights"].as_str().unwrap_or("").into(),
                    evidence_url: link(&actual, &links, "license"),
                    grant: serde_json::from_value(p["notables:grant"].clone()).ok(),
                },
            })
        })
        .collect();
    let links = data["links"].as_array().cloned().unwrap_or_default();
    Ok(Page {
        items,
        next: link(&actual, &links, "next"),
        remote_search,
    })
}
fn metadata_strings(value: &Value) -> Vec<String> {
    match value {
        Value::Array(values) => values.iter().flat_map(metadata_strings).collect(),
        Value::String(text) if !text.trim().is_empty() => vec![text.trim().to_owned()],
        Value::Object(_) => metadata_strings(&value["name"]),
        _ => vec![],
    }
}
fn metadata_text(value: &Value) -> String {
    let text = match value {
        Value::String(s) => s.clone(),
        Value::Array(values) => values
            .iter()
            .map(metadata_text)
            .collect::<Vec<_>>()
            .join(" · "),
        _ => String::new(),
    };
    if text.contains('<') {
        let doc = dom_query::Document::from(text.as_str());
        doc.select("script,style,iframe,object,embed").remove();
        doc.select("body")
            .text()
            .split_whitespace()
            .collect::<Vec<_>>()
            .join(" ")
    } else {
        text
    }
}
pub async fn archive_item(id: &str) -> Result<Item, Error> {
    if id.is_empty()
        || id.len() > 256
        || matches!(id, "." | "..")
        || !id
            .bytes()
            .all(|v| v.is_ascii_alphanumeric() || b"-_.".contains(&v))
    {
        return Err(Error::NotFound);
    }
    let bytes = fetch(
        &format!("https://archive.org/metadata/{id}"),
        None,
        None,
        4_000_000,
    )
    .await?;
    let v: Value = serde_json::from_slice(&bytes)
        .map_err(|_| Error::Preview("The Archive returned an unreadable record.".into()))?;
    let m = &v["metadata"];
    if !m.is_object() || v.get("error").is_some() || v["is_dark"] == true {
        return Err(Error::Preview("This Archive item is not available.".into()));
    }
    let restricted = m["access-restricted-item"] == true
        || m["access-restricted-item"] == "true"
        || m["collection"]
            .as_array()
            .is_some_and(|c| c.iter().any(|v| v == "inlibrary" || v == "printdisabled"));
    let public_files: Vec<_> = v["files"]
        .as_array()
        .into_iter()
        .flatten()
        .filter(|f| f["private"] != true && f["private"] != "true")
        .collect();
    let mut formats = Vec::new();
    for file in &public_files {
        let name = file["name"].as_str().unwrap_or("").to_ascii_lowercase();
        let format = if name.ends_with(".epub") {
            Some("EPUB")
        } else if name.ends_with(".pdf") {
            Some("PDF")
        } else if name.ends_with(".txt") {
            Some("Text")
        } else {
            None
        };
        if let Some(format) = format {
            if !formats.iter().any(|f| f == format) {
                formats.push(format.to_owned());
            }
        }
    }
    let file = v["files"]
        .as_array()
        .into_iter()
        .flatten()
        .filter(|f| f["private"] != true && f["private"] != "true")
        .filter_map(|f| {
            let name = f["name"].as_str()?;
            let lower = name.to_ascii_lowercase();
            if !lower.ends_with(".epub")
                || lower.contains("_preview")
                || lower.contains(".preview.")
            {
                return None;
            }
            let size = f["size"]
                .as_str()
                .and_then(|s| s.parse::<u64>().ok())
                .or_else(|| f["size"].as_u64())?;
            if size == 0 || size > super::epub::MAX_INPUT as u64 {
                return None;
            }
            Some((size, name))
        })
        .min_by_key(|(size, _)| *size);
    let download_url = file.filter(|_| !restricted).map(|(_, name)| {
        format!(
            "https://archive.org/download/{id}/{}",
            percent_encoding::utf8_percent_encode(name, percent_encoding::NON_ALPHANUMERIC)
        )
    });
    let pdf_download_url = public_files
        .iter()
        .filter_map(|file| {
            let name = file["name"].as_str()?;
            let lower = name.to_ascii_lowercase();
            let size = file["size"]
                .as_str()
                .and_then(|s| s.parse::<u64>().ok())
                .or_else(|| file["size"].as_u64())?;
            if restricted
                || !lower.ends_with(".pdf")
                || lower.contains("_preview")
                || lower.contains(".preview.")
                || size == 0
                || size > super::pdf::MAX_INPUT as u64
            {
                return None;
            }
            Some((size, name))
        })
        .min_by_key(|(size, _)| *size)
        .map(|(_, name)| {
            format!(
                "https://archive.org/download/{id}/{}",
                percent_encoding::utf8_percent_encode(name, percent_encoding::NON_ALPHANUMERIC)
            )
        });
    Ok(Item {
        metadata: BookMetadata {
            genres: metadata_strings(&m["subject"]),
            language: metadata_text(&m["language"]),
            publisher: metadata_text(&m["publisher"]),
            published: metadata_text(&m["date"]),
            pages: m["number_of_pages"]
                .as_u64()
                .or_else(|| m["number_of_pages"].as_str().and_then(|v| v.parse().ok())),
        },
        social: None,
        remote_id: id.into(),
        title: m["title"].as_str().unwrap_or(id).into(),
        author: metadata_text(&m["creator"]),
        description: metadata_text(&m["description"]),
        formats,
        canonical_url: Some(format!("https://archive.org/details/{id}")),
        download_url,
        pdf_download_url,
        preview_url: None,
        cover_url: Some(format!("https://archive.org/services/img/{id}")),
        licence: Licence {
            statement: metadata_text(&m["rights"]),
            evidence_url: Some(format!("https://archive.org/details/{id}")),
            grant: None,
        },
    })
}

pub async fn social_post(address: &str, token: &str, body: &Value) -> Result<Value, Error> {
    let target = url(address)?;
    let client = reqwest::Client::builder()
        .redirect(reqwest::redirect::Policy::none())
        .timeout(Duration::from_secs(20))
        .build()
        .map_err(|_| Error::Preview("Could not open this source.".into()))?;
    let mut response = client
        .post(target)
        .bearer_auth(token)
        .json(body)
        .send()
        .await
        .map_err(|_| Error::Preview("The action could not reach the source.".into()))?;
    if !response.status().is_success() {
        return Err(Error::Preview(format!(
            "The source rejected this action (HTTP {}).",
            response.status().as_u16()
        )));
    }
    if response.content_length().is_some_and(|n| n > 2_000_000) {
        return Err(Error::TooLarge);
    }
    let mut bytes = Vec::new();
    while let Some(chunk) = response
        .chunk()
        .await
        .map_err(|_| Error::Preview("The source response was interrupted.".into()))?
    {
        if bytes.len() + chunk.len() > 2_000_000 {
            return Err(Error::TooLarge);
        }
        bytes.extend_from_slice(&chunk);
    }
    serde_json::from_slice(&bytes)
        .map_err(|_| Error::Preview("The source did not acknowledge this action.".into()))
}
