//! Text and a conservative Markdown subset become reader data, never executable HTML.
use crate::error::Error;
use serde_json::{json, Value};

pub fn blocks(
    value: &str,
    markdown: bool,
    cancelled: &impl Fn() -> bool,
) -> Result<Vec<Value>, Error> {
    let mut blocks = Vec::new();
    let mut paragraph = Vec::new();
    let mut fence: Option<&str> = None;
    let mut code = Vec::new();
    let flush = |lines: &mut Vec<&str>, blocks: &mut Vec<Value>| {
        if !lines.is_empty() {
            blocks.push(json!({"kind":"p","runs":[{"text":lines.join("\n")}]}));
            lines.clear();
        }
    };
    for line in value.lines() {
        if cancelled() {
            return Err(Error::Cancelled);
        }
        if blocks.len() > 200_000 {
            return Err(Error::TooLarge);
        }
        let trimmed = line.trim();
        if markdown {
            if let Some(marker) = fence {
                if trimmed.starts_with(marker) {
                    blocks.push(json!({"kind":"p","runs":[{"text":code.join("\n"),"code":true}]}));
                    code.clear();
                    fence = None;
                } else {
                    code.push(line);
                }
                continue;
            }
            if trimmed.starts_with("```") || trimmed.starts_with("~~~") {
                flush(&mut paragraph, &mut blocks);
                fence = Some(&trimmed[..3]);
                continue;
            }
            let heading = trimmed.bytes().take_while(|&b| b == b'#').count();
            let numbered = trimmed
                .split_once(". ")
                .filter(|(n, _)| !n.is_empty() && n.bytes().all(|b| b.is_ascii_digit()));
            let special =
                if (1..=6).contains(&heading) && trimmed.as_bytes().get(heading) == Some(&b' ') {
                    Some((
                        if heading == 1 {
                            "h1"
                        } else if heading == 2 {
                            "h2"
                        } else {
                            "h3"
                        },
                        trimmed[heading..].trim(),
                        0,
                    ))
                } else if let Some(text) = trimmed.strip_prefix("> ") {
                    Some(("quote", text, 0))
                } else if let Some(text) = trimmed
                    .strip_prefix("- ")
                    .or_else(|| trimmed.strip_prefix("* "))
                    .or_else(|| trimmed.strip_prefix("+ "))
                {
                    Some(("li", text, 0))
                } else if let Some((n, text)) = numbered {
                    Some(("li", text, n.parse::<u64>().unwrap_or(1)))
                } else if matches!(trimmed, "---" | "***" | "___") {
                    Some(("hr", "", 0))
                } else {
                    None
                };
            if let Some((kind, text, number)) = special {
                flush(&mut paragraph, &mut blocks);
                blocks.push(json!({"kind":kind,"runs":if kind == "hr" {vec![]} else {vec![json!({"text":text})]},"number":number}));
                continue;
            }
        }
        if trimmed.is_empty() {
            flush(&mut paragraph, &mut blocks);
        } else {
            paragraph.push(line);
        }
    }
    flush(&mut paragraph, &mut blocks);
    if !code.is_empty() {
        blocks.push(json!({"kind":"p","runs":[{"text":code.join("\n"),"code":true}]}));
    }
    Ok(blocks)
}
