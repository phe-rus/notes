//! The readable mirror (spec 0002, AC-15): your folders as folders and your notes
//! as `.md` files beside the hidden `.notes/` store, so the notebook can be seen
//! in the OS's file manager. It is derived: it is rebuilt from the notes, never
//! synced, and it only ever removes files it wrote itself (the manifest lists them).
//! An edit made to a file outside the app is read back (see `detect`): applied when
//! the note has not changed in the app since the file was last written, and otherwise
//! kept beside it as "<name> (your edit).md", so no text is ever lost.

use std::collections::{BTreeMap, BTreeSet};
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

/// A small stable fingerprint of a file's text (FNV-1a), to tell "the file I wrote" from "a file someone edited".
fn fingerprint(text: &str) -> u64 {
    text.bytes().fold(0xcbf2_9ce4_8422_2325, |hash, byte| {
        (hash ^ u64::from(byte)).wrapping_mul(0x0100_0000_01b3)
    })
}

/// Where the fingerprints of the files last written are kept, beside the manifest.
fn seen_file(manifest: &Path) -> PathBuf {
    manifest.with_file_name("mirror-seen.json")
}

fn read_seen(manifest: &Path) -> Option<BTreeMap<String, u64>> {
    serde_json::from_slice(&fs::read(seen_file(manifest)).ok()?).ok()
}

fn write_seen(manifest: &Path, seen: &BTreeMap<String, u64>) -> io::Result<()> {
    fs::write(
        seen_file(manifest),
        serde_json::to_vec(seen).map_err(io::Error::other)?,
    )
}

/// A free name beside `path` for an edit that cannot be applied: "Name (your edit).md".
fn aside(path: &Path) -> PathBuf {
    let stem = path
        .file_stem()
        .map_or_else(|| "note".into(), |s| s.to_string_lossy().into_owned());
    let mut n = 1;
    loop {
        let label = if n == 1 {
            String::new()
        } else {
            format!(" {n}")
        };
        let candidate = path.with_file_name(format!("{stem} (your edit{label}).md"));
        if !candidate.exists() {
            return candidate;
        }
        n += 1;
    }
}

/// A note whose file was edited outside the app: its id and the file's new text.
pub struct Edited {
    pub id: String,
    pub content: String,
    /// The file's path in the notebook folder, as the fingerprints key it.
    pub path: String,
}

/// Records that these edits were read, so writing the notes back does not treat them as
/// something to keep aside.
pub fn accepted(manifest: &Path, edits: &[Edited]) {
    let mut seen = read_seen(manifest).unwrap_or_default();
    for edit in edits {
        seen.insert(edit.path.clone(), fingerprint(&edit.content));
    }
    let _ = write_seen(manifest, &seen);
}

/// Looks for `.md` files someone changed outside the app. A change is returned
/// only when the note is untouched in the app since its file was written and holds
/// plain text only. Any other edit is saved beside the file as "<name> (your edit).md"
/// before the app's own version is written back over it. The first run after this
/// was added only records what is there.
pub fn detect(root: &Path, items: &[Artifact], manifest: &Path) -> Vec<Edited> {
    let Some(seen) = read_seen(manifest) else {
        let first: BTreeMap<String, u64> = layout(items)
            .into_iter()
            .filter(|(_, item)| item.kind == Kind::File)
            .filter_map(|(path, _)| {
                let text = fs::read_to_string(root.join(&path)).ok()?;
                Some((path.to_string_lossy().into_owned(), fingerprint(&text)))
            })
            .collect();
        let _ = write_seen(manifest, &first);

        return Vec::new();
    };
    let mut edited = Vec::new();
    for (path, item) in layout(items)
        .into_iter()
        .filter(|(_, i)| i.kind == Kind::File)
    {
        let full = root.join(&path);
        let Ok(file) = fs::read_to_string(&full) else {
            continue;
        };
        let ours = contents(item);
        if file == ours {
            continue;
        }
        let last = seen.get(path.to_string_lossy().as_ref()).copied();
        if last == Some(fingerprint(&file)) {
            continue; // the file is what the app wrote; the app has changed since
        }
        let app_unchanged = last == Some(fingerprint(&ours));
        if app_unchanged && crate::core::markdown::is_plain(&item.body) && !file.trim().is_empty() {
            edited.push(Edited {
                id: item.id.clone(),
                content: file,
                path: path.to_string_lossy().into_owned(),
            });
        } else if !file.trim().is_empty() {
            let _ = fs::write(aside(&full), file);
        }
    }

    edited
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
    let mut seen: BTreeMap<String, u64> = BTreeMap::new();
    let before = read_seen(manifest).unwrap_or_default();

    for (path, item) in &wanted {
        let full = root.join(path);
        match item.kind {
            Kind::Folder => fs::create_dir_all(&full)?,
            Kind::File => {
                if let Some(parent) = full.parent() {
                    fs::create_dir_all(parent)?;
                }
                let body = contents(item);
                let key = path.to_string_lossy().into_owned();
                match fs::read_to_string(&full) {
                    Ok(existing) if existing == body => {}
                    Ok(existing) => {
                        // A file someone changed since the app wrote it is kept, not overwritten.
                        let edited = before
                            .get(&key)
                            .is_some_and(|h| *h != fingerprint(&existing));
                        if edited && !existing.trim().is_empty() {
                            fs::write(aside(&full), &existing)?;
                        }
                        fs::write(&full, &body)?;
                    }
                    Err(_) => fs::write(&full, &body)?,
                }
                seen.insert(key, fingerprint(&body));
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

    write_seen(manifest, &seen)?;

    write_manifest(manifest, &written)
}
