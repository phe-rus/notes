//! The readable mirror (spec 0002, AC-15): your folders as folders and your notes
//! as `.md` files beside the hidden `.notes/` store, so the notebook can be seen
//! in the OS's file manager. It is derived: it is rebuilt from the notes, never
//! synced, and it only ever removes files it wrote itself (the manifest lists them).
//! Interim: one way. An edit made to a file outside the app is not read back yet.

use std::collections::BTreeSet;
use std::fs;
use std::io;
use std::path::{Path, PathBuf};

use crate::core::model::{Artifact, Kind};

/// Characters no common file system accepts in a name, plus the ones that make
/// a name a path.
fn clean_name(name: &str) -> String {
    let cleaned: String = name
        .chars()
        .map(|c| match c {
            '/' | '\\' | ':' | '*' | '?' | '"' | '<' | '>' | '|' => '-',
            c if c.is_control() => ' ',
            c => c,
        })
        .collect();
    let cleaned = cleaned.trim().trim_matches('.').trim();
    let cleaned: String = cleaned.chars().take(100).collect();

    if cleaned.is_empty() {
        "Untitled".to_owned()
    } else {
        cleaned
    }
}

/// The path of every live item, relative to the notebook folder, walking the tree
/// from the top. Names are unique ignoring case within a folder: the second
/// "Ideas" becomes "Ideas 2". The app's own "All notes" view is not a folder.
fn layout(items: &[Artifact]) -> Vec<(PathBuf, &Artifact)> {
    let real: Vec<&Artifact> = items.iter().filter(|a| a.id != "all").collect();
    let ids: BTreeSet<&str> = real.iter().map(|a| a.id.as_str()).collect();
    let mut out = Vec::new();
    // Something whose folder is gone from the list sits at the top.
    let top = |a: &&Artifact| match a.parent_id.as_deref() {
        None => true,
        Some(parent) => !ids.contains(parent),
    };
    let first: Vec<&Artifact> = real.iter().copied().filter(top).collect();
    place_all(&real, &first, &PathBuf::new(), &mut out);

    out
}

fn place_all<'a>(
    all: &[&'a Artifact],
    these: &[&'a Artifact],
    dir: &Path,
    out: &mut Vec<(PathBuf, &'a Artifact)>,
) {
    let mut used: BTreeSet<String> = BTreeSet::new();
    for item in these {
        let ext = if item.kind == Kind::File { ".md" } else { "" };
        let base = clean_name(&item.name);
        let mut name = format!("{base}{ext}");
        let mut n = 2;
        while used.contains(&name.to_lowercase()) {
            name = format!("{base} {n}{ext}");
            n += 1;
        }
        used.insert(name.to_lowercase());
        let path = dir.join(&name);
        out.push((path.clone(), item));
        if item.kind == Kind::Folder {
            let inside: Vec<&Artifact> = all
                .iter()
                .copied()
                .filter(|a| a.parent_id.as_deref() == Some(item.id.as_str()))
                .collect();
            place_all(all, &inside, &path, out);
        }
    }
}

/// What a note's file says: its text, or just its name when it is empty.
fn contents(item: &Artifact) -> String {
    let text = item.text.trim_end();
    if text.is_empty() {
        return format!("# {}\n", item.name);
    }
    // The first line is the note's title; the rest already carries markdown markers.
    match text.split_once('\n') {
        Some((title, rest)) => format!("# {title}\n\n{rest}\n"),
        None => format!("# {text}\n"),
    }
}

fn read_manifest(path: &Path) -> Vec<PathBuf> {
    fs::read(path)
        .ok()
        .and_then(|bytes| serde_json::from_slice::<Vec<PathBuf>>(&bytes).ok())
        .unwrap_or_default()
}

fn write_manifest(path: &Path, files: &[PathBuf]) -> io::Result<()> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)?;
    }
    let json = serde_json::to_vec_pretty(files).map_err(io::Error::other)?;

    fs::write(path, json)
}

/// Brings the mirror in `root` up to date with `items` (live items, tree order).
/// Writes only what changed, removes what it wrote before that is gone, and
/// removes folders it made once they are empty. Never touches any other file.
pub fn sync(root: &Path, items: &[Artifact], manifest: &Path) -> io::Result<()> {
    let wanted = layout(items);
    let mut written: Vec<PathBuf> = Vec::new();

    for (path, item) in &wanted {
        let full = root.join(path);
        match item.kind {
            Kind::Folder => fs::create_dir_all(&full)?,
            Kind::File => {
                if let Some(parent) = full.parent() {
                    fs::create_dir_all(parent)?;
                }
                let body = contents(item);
                if fs::read_to_string(&full).ok().as_deref() != Some(body.as_str()) {
                    fs::write(&full, body)?;
                }
            }
        }
        written.push(path.clone());
    }

    let keep: BTreeSet<&PathBuf> = written.iter().collect();
    let mut old = read_manifest(manifest);
    // Deepest first, so a file goes before the folder that held it.
    old.sort_by_key(|path| std::cmp::Reverse(path.components().count()));
    for path in old.iter().filter(|path| !keep.contains(path)) {
        let full = root.join(path);
        if full.is_dir() {
            let _ = fs::remove_dir(&full);
        } else {
            let _ = fs::remove_file(&full);
        }
    }

    write_manifest(manifest, &written)
}
