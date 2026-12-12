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
    // Skip the whole subtree of a sensitive folder rather than promoting its
    // children to the root. Both writing and outside-edit detection use this walk.
    for item in these.iter().filter(|item| !item.sensitive) {
        let ext = if item.kind == Kind::File { ".md" } else { "" };
        let inside: Vec<&Artifact> = all
            .iter()
            .copied()
            .filter(|a| a.parent_id.as_deref() == Some(item.id.as_str()))
            .collect();
        let base = clean_name(&item.name);
        let mut name = format!("{base}{ext}");
        // A note that holds sub-notes also needs a folder of its own beside its file.
        let wants_dir = item.kind == Kind::File && !inside.is_empty();
        let mut n = 2;
        while used.contains(&name.to_lowercase())
            || (wants_dir && used.contains(&name.trim_end_matches(".md").to_lowercase()))
        {
            name = format!("{base} {n}{ext}");
            n += 1;
        }
        used.insert(name.to_lowercase());
        let path = dir.join(&name);
        out.push((path.clone(), item));
        if item.kind == Kind::Folder {
            place_all(all, &inside, &path, out);
        } else if wants_dir {
            let folder = name.trim_end_matches(".md").to_owned();
            used.insert(folder.to_lowercase());
            place_all(all, &inside, &dir.join(folder), out);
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

/// Remove only unchanged generated files. Preflight the entire manifest before
/// deleting anything, so outside edits prevent enabling Private without data loss.
pub fn remove_generated(root: &Path, manifest: &Path) -> io::Result<()> {
    remove_matching(root, manifest, |_| true)
}

/// Only the generated text and attachment copies belonging to this note.
pub fn remove_note_generated(
    root: &Path,
    manifest: &Path,
    item: &Artifact,
    items: &[Artifact],
) -> io::Result<()> {
    let Some((note_path, _)) = layout(items).into_iter().find(|(_, a)| a.id == item.id) else {
        return Ok(());
    };
    let mut images = Vec::new();
    if let Ok(body) = serde_json::from_str(&item.body) {
        image_refs(&body, &mut images);
    }
    let prefixes: Vec<String> = images
        .iter()
        .map(|(id, _, _)| format!("{} - {}", clean_name(&item.name), id.get(..8).unwrap_or(id)))
        .collect();
    remove_matching(root, manifest, |path| {
        path == note_path
            || (path.parent() == note_path.parent()
                && path
                    .file_stem()
                    .and_then(|s| s.to_str())
                    .is_some_and(|stem| {
                        prefixes.iter().any(|prefix| {
                            stem.strip_prefix(prefix).is_some_and(|suffix| {
                                suffix.is_empty()
                                    || suffix.strip_prefix(' ').is_some_and(|n| {
                                        !n.is_empty() && n.bytes().all(|b| b.is_ascii_digit())
                                    })
                            })
                        })
                    }))
    })
}

fn remove_matching(
    root: &Path,
    manifest: &Path,
    selected: impl Fn(&Path) -> bool,
) -> io::Result<()> {
    let bytes = match fs::read(manifest) {
        Ok(bytes) => bytes,
        Err(error) if error.kind() == io::ErrorKind::NotFound => return Ok(()),
        Err(error) => return Err(error),
    };
    let mut owned: Vec<PathBuf> = serde_json::from_slice(&bytes).map_err(io::Error::other)?;
    let kept: Vec<PathBuf> = owned
        .iter()
        .filter(|path| !selected(path))
        .cloned()
        .collect();
    owned.retain(|path| selected(path));
    let mut seen = read_seen(manifest).unwrap_or_default();
    for path in &owned {
        // A local manifest must never authorize cleanup outside the mirror or
        // through a symlink, including a symlink in a parent directory.
        if path.as_os_str().is_empty()
            || path
                .components()
                .any(|part| !matches!(part, std::path::Component::Normal(_)))
            || path.starts_with(".notes")
        {
            return Err(io::Error::other("The readable file list is invalid."));
        }
        let mut full = root.to_path_buf();
        for part in path.components() {
            full.push(part);
            match fs::symlink_metadata(&full) {
                Ok(meta) if meta.file_type().is_symlink() => {
                    return Err(io::Error::other(
                        "A readable file path is a symbolic link. Private was not enabled.",
                    ));
                }
                Ok(_) => {}
                Err(error) if error.kind() == io::ErrorKind::NotFound => break,
                Err(error) => return Err(error),
            }
        }
        match fs::metadata(&full) {
            Ok(meta) if meta.is_file() => {
                let bytes = fs::read(&full)?;
                if seen.get(path.to_string_lossy().as_ref()) != Some(&fingerprint_bytes(&bytes)) {
                    return Err(io::Error::other("A readable file has outside edits. Save or move those edits before enabling Private."));
                }
            }
            Ok(meta) if meta.is_dir() => {}
            Ok(_) => {
                return Err(io::Error::other(
                    "A readable file cannot be removed safely.",
                ))
            }
            Err(error) if error.kind() == io::ErrorKind::NotFound => {}
            Err(error) => return Err(error),
        }
    }
    owned.sort_by_key(|path| std::cmp::Reverse(path.components().count()));
    for path in &owned {
        let full = root.join(path);
        match fs::symlink_metadata(&full) {
            Ok(meta) if meta.is_dir() => match fs::remove_dir(&full) {
                Ok(()) => {}
                Err(error) if error.kind() == io::ErrorKind::DirectoryNotEmpty => {}
                Err(error) => return Err(error),
            },
            Ok(_) => fs::remove_file(&full)?,
            Err(error) if error.kind() == io::ErrorKind::NotFound => {}
            Err(error) => return Err(error),
        }
    }
    seen.retain(|path, _| !selected(Path::new(path)));
    write_seen(manifest, &seen)?;
    write_manifest(manifest, &kept)
}

/// Brings the mirror in `root` up to date with `items` (live items, tree order).
/// Writes only what changed, removes what it wrote before that is gone, and
/// removes folders it made once they are empty. Never touches any other file.
pub fn sync(
    root: &Path,
    items: &[Artifact],
    manifest: &Path,
    store: &crate::core::notebook::Notebook,
) -> io::Result<()> {
    let wanted = layout(items);
    let owned = read_manifest(manifest);
    let mut written: Vec<PathBuf> = Vec::new();
    let mut seen: BTreeMap<String, u64> = BTreeMap::new();
    let before = read_seen(manifest).unwrap_or_default();

    for (path, item) in &wanted {
        let full = root.join(path);
        match item.kind {
            Kind::Folder => fs::create_dir_all(&full)?,
            Kind::File => {
                if full.exists() && !owned.contains(path) {
                    return Err(io::Error::other("A readable file would replace a file you added. Move that file before creating readable copies."));
                }
                if let Some(parent) = full.parent() {
                    fs::create_dir_all(parent)?;
                }
                let mut body = contents(item);
                body.push_str(&image_copies(
                    root,
                    path,
                    item,
                    store,
                    &owned,
                    &before,
                    &mut written,
                    &mut seen,
                )?);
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
            if path.extension().and_then(|ext| ext.to_str()) != Some("md")
                && fs::read(&full).ok().is_some_and(|data| {
                    before.get(path.to_string_lossy().as_ref()) != Some(&fingerprint_bytes(&data))
                })
            {
                continue;
            }
            let _ = fs::remove_file(&full);
        }
    }

    write_seen(manifest, &seen)?;

    write_manifest(manifest, &written)
}

fn image_refs(value: &serde_json::Value, out: &mut Vec<(String, String, String)>) {
    if let (Some(id), Some(mime)) = (
        value.get("blobId").and_then(|v| v.as_str()),
        value.get("mime").and_then(|v| v.as_str()),
    ) {
        if mime.starts_with("image/") && !out.iter().any(|entry| entry.0 == id) {
            let label = value
                .get("caption")
                .and_then(|v| v.as_str())
                .filter(|text| !text.is_empty())
                .or_else(|| value.get("alt").and_then(|v| v.as_str()))
                .unwrap_or("Image");
            out.push((id.into(), mime.into(), label.into()));
        }
    }
    if let Some(root) = value.get("root") {
        image_refs(root, out);
    }
    for key in ["children", "images"] {
        if let Some(children) = value.get(key).and_then(|v| v.as_array()) {
            for child in children {
                image_refs(child, out);
            }
        }
    }
}

fn image_copies(
    root: &Path,
    note_path: &Path,
    item: &Artifact,
    store: &crate::core::notebook::Notebook,
    owned: &[PathBuf],
    previous: &BTreeMap<String, u64>,
    written: &mut Vec<PathBuf>,
    seen: &mut BTreeMap<String, u64>,
) -> io::Result<String> {
    let Ok(value) = serde_json::from_str::<serde_json::Value>(&item.body) else {
        return Ok(String::new());
    };
    let mut refs = Vec::new();
    image_refs(&value, &mut refs);
    let mut links = String::new();
    for (id, mime, label) in refs {
        let extension = match mime.as_str() {
            "image/jpeg" => "jpg",
            "image/png" => "png",
            "image/webp" => "webp",
            "image/gif" => "gif",
            "image/avif" => "avif",
            "image/bmp" => "bmp",
            _ => continue,
        };
        let bytes = store.load_blob(&id).map_err(io::Error::other)?;
        let parent = note_path.parent().unwrap_or_else(|| Path::new(""));
        let base = format!(
            "{} - {}",
            clean_name(&item.name),
            id.get(..8).unwrap_or(&id)
        );
        let mut n = 1;
        let path = loop {
            let suffix = if n == 1 {
                String::new()
            } else {
                format!(" {n}")
            };
            let path = parent.join(format!("{base}{suffix}.{extension}"));
            let target = root.join(&path);
            if !target.exists()
                || (owned.contains(&path)
                    && fs::read(&target).ok().is_some_and(|data| {
                        previous.get(path.to_string_lossy().as_ref())
                            == Some(&fingerprint_bytes(&data))
                    }))
                || fs::read(&target).ok().as_deref() == Some(&bytes)
            {
                break path;
            }
            n += 1;
        };
        let target = root.join(&path);
        if fs::read(&target).ok().as_deref() != Some(&bytes) {
            fs::write(&target, &bytes)?;
        }
        seen.insert(
            path.to_string_lossy().into_owned(),
            fingerprint_bytes(&bytes),
        );
        let file = path.file_name().unwrap().to_string_lossy();
        links.push_str(&format!(
            "\n![{}](<{}>)\n",
            label
                .replace('\\', "\\\\")
                .replace('[', "\\[")
                .replace(']', "\\]"),
            file
        ));
        written.push(path);
    }
    Ok(links)
}

fn fingerprint_bytes(bytes: &[u8]) -> u64 {
    bytes.iter().fold(0xcbf2_9ce4_8422_2325, |hash, byte| {
        (hash ^ u64::from(*byte)).wrapping_mul(0x0100_0000_01b3)
    })
}
