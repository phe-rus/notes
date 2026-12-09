//! Reads the readable mirror's `.md` files back into a note (spec 0002, AC-15).
//! It understands exactly what `mirror.rs` writes: a `# Title`, `## ` headings,
//! `- ` bullets, `1. ` numbers, `- [ ] ` / `- [x] ` checks, `| a | b |` table rows
//! and plain lines. Anything else is a plain line, so no text is ever dropped.

use serde_json::{json, Value};

use crate::core::starter::{element, item, list, text_node};

/// A note read from a file: its title, the editor's JSON, and the saved plain text.
pub struct Imported {
    pub title: String,
    pub body: String,
    pub text: String,
}

enum Run {
    Bullets(Vec<String>),
    Numbers(Vec<String>),
    Checks(Vec<(bool, String)>),
    Table(Vec<Vec<String>>),
}

/// True when a note's stored body holds only what the mirror can express, so
/// replacing it from a file cannot lose a picture, recording or drawing.
pub fn is_plain(body: &str) -> bool {
    let Ok(json) = serde_json::from_str::<Value>(body) else {
        return false;
    };
    fn plain(node: &Value) -> bool {
        const ALLOWED: &[&str] = &[
            "root",
            "paragraph",
            "heading",
            "list",
            "listitem",
            "text",
            "hashtag",
            "link",
            "linebreak",
            "table",
            "tablerow",
            "tablecell",
            "tab",
            "code",
            "code-highlight",
        ];
        let kind = node.get("type").and_then(Value::as_str).unwrap_or("");
        ALLOWED.contains(&kind)
            && node
                .get("children")
                .and_then(Value::as_array)
                .map_or(true, |children| children.iter().all(plain))
    }

    json.get("root").map_or(false, plain)
}

fn cells(line: &str) -> Option<Vec<String>> {
    let line = line.trim();
    if !(line.starts_with('|') && line.ends_with('|') && line.len() >= 2) {
        return None;
    }
    let inner = &line[1..line.len() - 1];
    let row: Vec<String> = inner.split('|').map(|c| c.trim().to_owned()).collect();
    // A markdown separator row ("|---|---|") is not data.
    let separator = row
        .iter()
        .all(|c| !c.is_empty() && c.chars().all(|ch| matches!(ch, '-' | ':' | ' ')));

    if separator {
        Some(Vec::new())
    } else {
        Some(row)
    }
}

fn flush(run: &mut Option<Run>, nodes: &mut Vec<Value>, lines: &mut Vec<String>) {
    let Some(finished) = run.take() else { return };
    match finished {
        Run::Bullets(items) => {
            let rows = items
                .iter()
                .enumerate()
                .map(|(i, t)| item(t, i + 1, None))
                .collect();
            nodes.push(list("bullet", rows));
            lines.extend(items.iter().map(|t| format!("- {t}")));
        }
        Run::Numbers(items) => {
            let rows = items
                .iter()
                .enumerate()
                .map(|(i, t)| item(t, i + 1, None))
                .collect();
            nodes.push(element(
                "list",
                json!({"listType": "number", "start": 1, "tag": "ol"}),
                rows,
            ));
            lines.extend(
                items
                    .iter()
                    .enumerate()
                    .map(|(i, t)| format!("{}. {t}", i + 1)),
            );
        }
        Run::Checks(items) => {
            let rows = items
                .iter()
                .enumerate()
                .map(|(i, (done, t))| item(t, i + 1, Some(*done)))
                .collect();
            nodes.push(list("check", rows));
            lines.extend(
                items
                    .iter()
                    .map(|(done, t)| format!("- [{}] {t}", if *done { "x" } else { " " })),
            );
        }
        Run::Table(rows) => {
            let body = rows
                .iter()
                .enumerate()
                .map(|(r, row)| {
                    let cells = row
                        .iter()
                        .map(|text| {
                            element(
                                "tablecell",
                                json!({"headerState": if r == 0 { 1 } else { 0 }, "colSpan": 1, "rowSpan": 1}),
                                vec![element("paragraph", json!({}), vec![text_node(text)])],
                            )
                        })
                        .collect();
                    element("tablerow", json!({}), cells)
                })
                .collect();
            nodes.push(element("table", json!({}), body));
            lines.extend(rows.iter().map(|row| format!("| {} |", row.join(" | "))));
        }
    }
}

/// Reads one file's text. `None` when it has no words at all.
pub fn read(source: &str) -> Option<Imported> {
    let mut rest = source.lines().map(str::trim_end).peekable();
    while rest.peek().is_some_and(|line| line.trim().is_empty()) {
        rest.next();
    }
    let first = rest.next()?;
    let title = first.strip_prefix("# ").unwrap_or(first).trim().to_owned();
    if title.is_empty() {
        return None;
    }
    let mut nodes = vec![element(
        "heading",
        json!({"tag": "h1"}),
        vec![text_node(&title)],
    )];
    let mut lines = vec![title.clone()];
    let mut run: Option<Run> = None;

    // Inside a ``` fence every line, blank ones too, belongs to the code block.
    let mut fence: Option<(String, Vec<String>)> = None;

    for line in rest {
        if let Some((language, code)) = fence.as_mut() {
            if line.trim() == "```" {
                let kids: Vec<Value> = code
                    .iter()
                    .enumerate()
                    .flat_map(|(i, text)| {
                        let mut parts = Vec::new();
                        if i > 0 {
                            parts.push(json!({"type": "linebreak", "version": 1}));
                        }
                        if !text.is_empty() {
                            parts.push(text_node(text));
                        }
                        parts
                    })
                    .collect();
                // No language written means the editor reads it from the code.
                let extra = if language.is_empty() { json!({}) } else { json!({"language": language}) };
                nodes.push(element("code", extra, kids));
                lines.push(format!("```{language}"));
                lines.extend(code.iter().cloned());
                lines.push("```".to_owned());
                fence = None;
            } else {
                code.push(line.to_owned());
            }
            continue;
        }
        let trimmed = line.trim();
        if let Some(language) = trimmed.strip_prefix("```") {
            flush(&mut run, &mut nodes, &mut lines);
            fence = Some((language.trim().to_owned(), Vec::new()));
            continue;
        }
        if trimmed.is_empty() {
            flush(&mut run, &mut nodes, &mut lines);
            continue;
        }
        if let Some(row) = cells(trimmed) {
            if !matches!(run, Some(Run::Table(_))) {
                flush(&mut run, &mut nodes, &mut lines);
                run = Some(Run::Table(Vec::new()));
            }
            if let (Some(Run::Table(rows)), false) = (run.as_mut(), row.is_empty()) {
                rows.push(row);
            }
        } else if let Some(text) = trimmed
            .strip_prefix("- [ ] ")
            .map(|t| (false, t))
            .or_else(|| trimmed.strip_prefix("- [x] ").map(|t| (true, t)))
        {
            if !matches!(run, Some(Run::Checks(_))) {
                flush(&mut run, &mut nodes, &mut lines);
                run = Some(Run::Checks(Vec::new()));
            }
            if let Some(Run::Checks(items)) = run.as_mut() {
                items.push((text.0, text.1.to_owned()));
            }
        } else if let Some(text) = trimmed
            .strip_prefix("- ")
            .or_else(|| trimmed.strip_prefix("* "))
        {
            if !matches!(run, Some(Run::Bullets(_))) {
                flush(&mut run, &mut nodes, &mut lines);
                run = Some(Run::Bullets(Vec::new()));
            }
            if let Some(Run::Bullets(items)) = run.as_mut() {
                items.push(text.to_owned());
            }
        } else if let Some(text) = numbered(trimmed) {
            if !matches!(run, Some(Run::Numbers(_))) {
                flush(&mut run, &mut nodes, &mut lines);
                run = Some(Run::Numbers(Vec::new()));
            }
            if let Some(Run::Numbers(items)) = run.as_mut() {
                items.push(text.to_owned());
            }
        } else {
            flush(&mut run, &mut nodes, &mut lines);
            let heading = trimmed
                .strip_prefix("### ")
                .map(|t| ("h3", t))
                .or_else(|| trimmed.strip_prefix("## ").map(|t| ("h2", t)));
            match heading {
                Some((tag, text)) => {
                    nodes.push(element(
                        "heading",
                        json!({"tag": tag}),
                        vec![text_node(text)],
                    ));
                    lines.push(format!("## {text}"));
                }
                None => {
                    nodes.push(element("paragraph", json!({}), vec![text_node(trimmed)]));
                    lines.push(trimmed.to_owned());
                }
            }
        }
    }
    flush(&mut run, &mut nodes, &mut lines);
    // A fence left open at the end of the file still keeps its lines.
    if let Some((language, code)) = fence {
        lines.push(format!("```{language}"));
        lines.extend(code.iter().cloned());
        nodes.push(element(
            "code",
            if language.is_empty() { json!({}) } else { json!({"language": language}) },
            code.iter().enumerate().flat_map(|(i, text)| {
                let mut parts = Vec::new();
                if i > 0 {
                    parts.push(json!({"type": "linebreak", "version": 1}));
                }
                if !text.is_empty() {
                    parts.push(text_node(text));
                }
                parts
            }).collect(),
        ));
    }

    let root = element("root", json!({}), nodes);

    Some(Imported {
        title,
        body: json!({ "root": root }).to_string(),
        text: lines.join("\n"),
    })
}

/// "3. text" gives "text".
fn numbered(line: &str) -> Option<&str> {
    let (digits, rest) = line.split_once(". ")?;
    (!digits.is_empty() && digits.chars().all(|c| c.is_ascii_digit())).then_some(rest)
}
