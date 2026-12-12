//! A book written out as one file the person keeps: Markdown, plain text, EPUB or Word (DOCX).
//! Only what the person picked goes in, in the order they picked it. Nothing here is sealed:
//! the person chose a plaintext file, and the export dialog says so.

use crate::core::model::BookConfig;

/// One chapter: its name and what it says as lines (the first line is the title).
pub struct Piece {
    pub name: String,
    pub text: String,
    /// The front or back page this note fills (copyright, dedication...), when it is one.
    pub slot: Option<String>,
}

/// The copyright page a book gets when the author has not written one, from the book's details.
pub fn auto_copyright(book: &BookConfig, year: u64) -> Piece {
    let who = if book.pen_name.is_empty() { "the author" } else { book.pen_name.as_str() };
    let mut lines = vec![format!("© {year} {who}")];
    if let Some(origin) = &book.originality {
        let source = origin.source.as_deref().filter(|s| !s.is_empty());
        match origin.basis.as_str() {
            "publicDomain" => lines.push(match source {
                Some(s) => format!("A public domain work, from {s}."),
                None => "A public domain work.".into(),
            }),
            "permission" => lines.push(match source {
                Some(s) => format!("Used with permission: {s}."),
                None => "Used with permission.".into(),
            }),
            _ => {}
        }
    }
    for credit in &book.credits {
        if !credit.text.is_empty() {
            lines.push(credit.text.clone());
        }
    }
    Piece {
        name: "Copyright".into(),
        text: format!("Copyright\n{}", lines.join("\n")),
        slot: Some("copyright".into()),
    }
}

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Format {
    Markdown,
    Text,
    Epub,
    Docx,
}

impl Format {
    pub fn parse(name: &str) -> Option<Format> {
        Some(match name {
            "md" => Format::Markdown,
            "txt" => Format::Text,
            "epub" => Format::Epub,
            "docx" => Format::Docx,
            _ => return None,
        })
    }
}

/// The lines of a chapter after its title, which the export writes itself.
fn body_lines(piece: &Piece) -> Vec<&str> {
    let mut lines = piece.text.lines();
    lines.next();
    lines.collect()
}

enum Block<'a> {
    Heading(&'a str),
    Bullet(&'a str),
    Paragraph(&'a str),
}

fn blocks<'a>(lines: &[&'a str]) -> Vec<Block<'a>> {
    lines
        .iter()
        .filter(|line| !line.trim().is_empty())
        .map(|line| {
            let line = line.trim_end();
            if let Some(rest) = line.strip_prefix("### ").or_else(|| line.strip_prefix("## ")) {
                Block::Heading(rest)
            } else if let Some(rest) = line.strip_prefix("- ").or_else(|| line.strip_prefix("* ")) {
                Block::Bullet(rest)
            } else {
                Block::Paragraph(line)
            }
        })
        .collect()
}

fn escape(text: &str) -> String {
    text.replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
        .replace('"', "&quot;")
}

pub fn markdown(book: &BookConfig, pieces: &[Piece]) -> String {
    let mut out = format!("# {}\n", book.title);
    if !book.subtitle.is_empty() {
        out.push_str(&format!("\n*{}*\n", book.subtitle));
    }
    if !book.pen_name.is_empty() {
        out.push_str(&format!("\nby {}\n", book.pen_name));
    }
    for piece in pieces {
        out.push_str(&format!("\n---\n\n## {}\n\n", piece.name));
        for line in body_lines(piece) {
            out.push_str(line);
            out.push('\n');
        }
    }
    out
}

pub fn plain(book: &BookConfig, pieces: &[Piece]) -> String {
    let mut out = format!("{}\n", book.title);
    if !book.subtitle.is_empty() {
        out.push_str(&format!("{}\n", book.subtitle));
    }
    if !book.pen_name.is_empty() {
        out.push_str(&format!("by {}\n", book.pen_name));
    }
    for piece in pieces {
        out.push_str(&format!("\n\n{}\n\n", piece.name));
        for line in body_lines(piece) {
            let line = line
                .trim_start_matches("### ")
                .trim_start_matches("## ");
            out.push_str(line);
            out.push('\n');
        }
    }
    out
}

// ---- A zip file written by hand: stored entries only, which is all EPUB and DOCX need. ----

fn crc32(data: &[u8]) -> u32 {
    let mut crc = 0xFFFF_FFFFu32;
    for &byte in data {
        crc ^= u32::from(byte);
        for _ in 0..8 {
            crc = if crc & 1 == 1 { (crc >> 1) ^ 0xEDB8_8320 } else { crc >> 1 };
        }
    }
    !crc
}

struct Zip {
    bytes: Vec<u8>,
    directory: Vec<u8>,
    count: u16,
}

impl Zip {
    fn new() -> Zip {
        Zip { bytes: Vec::new(), directory: Vec::new(), count: 0 }
    }

    fn add(&mut self, name: &str, data: &[u8]) {
        let crc = crc32(data);
        let offset = self.bytes.len() as u32;
        let size = data.len() as u32;
        let name_bytes = name.as_bytes();
        // Local header.
        self.bytes.extend_from_slice(&0x0403_4b50u32.to_le_bytes());
        self.bytes.extend_from_slice(&20u16.to_le_bytes());
        self.bytes.extend_from_slice(&0x0800u16.to_le_bytes()); // names are UTF-8
        self.bytes.extend_from_slice(&0u16.to_le_bytes()); // stored
        self.bytes.extend_from_slice(&0u16.to_le_bytes());
        self.bytes.extend_from_slice(&0x0021u16.to_le_bytes()); // 1980-01-01
        self.bytes.extend_from_slice(&crc.to_le_bytes());
        self.bytes.extend_from_slice(&size.to_le_bytes());
        self.bytes.extend_from_slice(&size.to_le_bytes());
        self.bytes.extend_from_slice(&(name_bytes.len() as u16).to_le_bytes());
        self.bytes.extend_from_slice(&0u16.to_le_bytes());
        self.bytes.extend_from_slice(name_bytes);
        self.bytes.extend_from_slice(data);
        // Central directory entry.
        let d = &mut self.directory;
        d.extend_from_slice(&0x0201_4b50u32.to_le_bytes());
        d.extend_from_slice(&20u16.to_le_bytes());
        d.extend_from_slice(&20u16.to_le_bytes());
        d.extend_from_slice(&0x0800u16.to_le_bytes());
        d.extend_from_slice(&0u16.to_le_bytes());
        d.extend_from_slice(&0u16.to_le_bytes());
        d.extend_from_slice(&0x0021u16.to_le_bytes());
        d.extend_from_slice(&crc.to_le_bytes());
        d.extend_from_slice(&size.to_le_bytes());
        d.extend_from_slice(&size.to_le_bytes());
        d.extend_from_slice(&(name_bytes.len() as u16).to_le_bytes());
        d.extend_from_slice(&[0u8; 8]); // extra, comment, disk, internal attrs
        d.extend_from_slice(&0u32.to_le_bytes());
        d.extend_from_slice(&offset.to_le_bytes());
        d.extend_from_slice(name_bytes);
        self.count += 1;
    }

    fn finish(mut self) -> Vec<u8> {
        let start = self.bytes.len() as u32;
        let length = self.directory.len() as u32;
        self.bytes.extend_from_slice(&self.directory);
        self.bytes.extend_from_slice(&0x0605_4b50u32.to_le_bytes());
        self.bytes.extend_from_slice(&[0u8; 4]);
        self.bytes.extend_from_slice(&self.count.to_le_bytes());
        self.bytes.extend_from_slice(&self.count.to_le_bytes());
        self.bytes.extend_from_slice(&length.to_le_bytes());
        self.bytes.extend_from_slice(&start.to_le_bytes());
        self.bytes.extend_from_slice(&0u16.to_le_bytes());
        self.bytes
    }
}

fn chapter_xhtml(piece: &Piece, language: &str) -> String {
    let mut body = String::new();
    let mut in_list = false;
    for block in blocks(&body_lines(piece)) {
        if !matches!(block, Block::Bullet(_)) && in_list {
            body.push_str("</ul>\n");
            in_list = false;
        }
        match block {
            Block::Heading(text) => body.push_str(&format!("<h2>{}</h2>\n", escape(text))),
            Block::Bullet(text) => {
                if !in_list {
                    body.push_str("<ul>\n");
                    in_list = true;
                }
                body.push_str(&format!("<li>{}</li>\n", escape(text)));
            }
            Block::Paragraph(text) => body.push_str(&format!("<p>{}</p>\n", escape(text))),
        }
    }
    if in_list {
        body.push_str("</ul>\n");
    }
    format!(
        "<?xml version=\"1.0\" encoding=\"utf-8\"?>\n<!DOCTYPE html>\n<html xmlns=\"http://www.w3.org/1999/xhtml\" xml:lang=\"{lang}\" lang=\"{lang}\"><head><meta charset=\"utf-8\"/><title>{title}</title><link rel=\"stylesheet\" href=\"style.css\"/></head><body><h1>{title}</h1>\n{body}</body></html>\n",
        lang = escape(language),
        title = escape(&piece.name),
    )
}

/// The picture's type from its first bytes, as the extension and media type an EPUB needs.
fn image_kind(bytes: &[u8]) -> Option<(&'static str, &'static str)> {
    if bytes.starts_with(&[0x89, b'P', b'N', b'G']) {
        Some(("png", "image/png"))
    } else if bytes.starts_with(&[0xFF, 0xD8]) {
        Some(("jpg", "image/jpeg"))
    } else if bytes.len() > 12 && &bytes[0..4] == b"RIFF" && &bytes[8..12] == b"WEBP" {
        Some(("webp", "image/webp"))
    } else {
        None
    }
}

pub fn epub(book: &BookConfig, pieces: &[Piece], id: &str, cover: Option<&[u8]>) -> Vec<u8> {
    let mut zip = Zip::new();
    zip.add("mimetype", b"application/epub+zip");
    zip.add(
        "META-INF/container.xml",
        b"<?xml version=\"1.0\"?>\n<container version=\"1.0\" xmlns=\"urn:oasis:names:tc:opendocument:xmlns:container\"><rootfiles><rootfile full-path=\"OEBPS/content.opf\" media-type=\"application/oebps-package+xml\"/></rootfiles></container>\n",
    );
    zip.add(
        "OEBPS/style.css",
        b"body{font-family:serif;line-height:1.5}h1{margin:2em 0 1em}p{margin:0 0 .8em;text-indent:0}\n",
    );
    let language = if book.language.is_empty() { "en" } else { book.language.as_str() };
    let mut manifest = String::new();
    let mut spine = String::new();
    // A title page, after the cover and before everything else.
    zip.add(
        "OEBPS/title.xhtml",
        format!(
            "<?xml version=\"1.0\" encoding=\"utf-8\"?>\n<!DOCTYPE html>\n<html xmlns=\"http://www.w3.org/1999/xhtml\" xml:lang=\"{lang}\" lang=\"{lang}\"><head><meta charset=\"utf-8\"/><title>{title}</title><style>body{{text-align:center;margin-top:30%}}h1{{margin:0 0 .4em}}p{{margin:.3em 0}}</style></head><body><h1>{title}</h1>{sub}{by}</body></html>\n",
            lang = escape(language),
            title = escape(&book.title),
            sub = if book.subtitle.is_empty() { String::new() } else { format!("<p><em>{}</em></p>", escape(&book.subtitle)) },
            by = if book.pen_name.is_empty() { String::new() } else { format!("<p>{}</p>", escape(&book.pen_name)) },
        )
        .as_bytes(),
    );
    let mut cover_meta = String::new();
    if let Some((bytes, (extension, media))) = cover.and_then(|b| image_kind(b).map(|k| (b, k))) {
        zip.add(&format!("OEBPS/cover.{extension}"), bytes);
        zip.add(
            "OEBPS/cover.xhtml",
            format!(
                "<?xml version=\"1.0\" encoding=\"utf-8\"?>\n<!DOCTYPE html>\n<html xmlns=\"http://www.w3.org/1999/xhtml\"><head><meta charset=\"utf-8\"/><title>Cover</title><style>body{{margin:0;text-align:center}}img{{max-width:100%;max-height:100vh}}</style></head><body><img src=\"cover.{extension}\" alt=\"Cover\"/></body></html>\n"
            )
            .as_bytes(),
        );
        manifest.push_str(&format!(
            "<item id=\"cover-image\" href=\"cover.{extension}\" media-type=\"{media}\" properties=\"cover-image\"/><item id=\"cover\" href=\"cover.xhtml\" media-type=\"application/xhtml+xml\"/>"
        ));
        spine.push_str("<itemref idref=\"cover\"/>");
        cover_meta.push_str("<meta name=\"cover\" content=\"cover-image\"/>");
    }
    let mut nav = String::new();
    manifest.push_str("<item id=\"title\" href=\"title.xhtml\" media-type=\"application/xhtml+xml\"/>");
    spine.push_str("<itemref idref=\"title\"/>");
    for (index, piece) in pieces.iter().enumerate() {
        let file = format!("chapter-{}.xhtml", index + 1);
        zip.add(&format!("OEBPS/{file}"), chapter_xhtml(piece, language).as_bytes());
        manifest.push_str(&format!(
            "<item id=\"c{n}\" href=\"{file}\" media-type=\"application/xhtml+xml\"/>",
            n = index + 1
        ));
        spine.push_str(&format!("<itemref idref=\"c{}\"/>", index + 1));
        nav.push_str(&format!("<li><a href=\"{file}\">{}</a></li>", escape(&piece.name)));
    }
    zip.add(
        "OEBPS/nav.xhtml",
        format!(
            "<?xml version=\"1.0\" encoding=\"utf-8\"?>\n<!DOCTYPE html>\n<html xmlns=\"http://www.w3.org/1999/xhtml\" xmlns:epub=\"http://www.idpf.org/2007/ops\"><head><meta charset=\"utf-8\"/><title>Contents</title></head><body><nav epub:type=\"toc\"><h1>Contents</h1><ol>{nav}</ol></nav></body></html>\n"
        )
        .as_bytes(),
    );
    let author = if book.pen_name.is_empty() {
        String::new()
    } else {
        format!("<dc:creator>{}</dc:creator>", escape(&book.pen_name))
    };
    zip.add(
        "OEBPS/content.opf",
        format!(
            "<?xml version=\"1.0\" encoding=\"utf-8\"?>\n<package xmlns=\"http://www.idpf.org/2007/opf\" version=\"3.0\" unique-identifier=\"id\"><metadata xmlns:dc=\"http://purl.org/dc/elements/1.1/\"><dc:identifier id=\"id\">urn:notables:{id}</dc:identifier><dc:title>{title}</dc:title>{author}<dc:language>{lang}</dc:language>{cover_meta}<meta property=\"dcterms:modified\">2000-01-01T00:00:00Z</meta></metadata><manifest><item id=\"nav\" href=\"nav.xhtml\" media-type=\"application/xhtml+xml\" properties=\"nav\"/><item id=\"css\" href=\"style.css\" media-type=\"text/css\"/>{manifest}</manifest><spine>{spine}</spine></package>\n",
            id = escape(id),
            title = escape(&book.title),
            lang = escape(language),
        )
        .as_bytes(),
    );
    zip.finish()
}

fn docx_paragraph(text: &str, style: Option<&str>) -> String {
    let style = style
        .map(|s| format!("<w:pPr><w:pStyle w:val=\"{s}\"/></w:pPr>"))
        .unwrap_or_default();
    format!(
        "<w:p>{style}<w:r><w:t xml:space=\"preserve\">{}</w:t></w:r></w:p>",
        escape(text)
    )
}

pub fn docx(book: &BookConfig, pieces: &[Piece]) -> Vec<u8> {
    let mut body = docx_paragraph(&book.title, Some("Title"));
    if !book.subtitle.is_empty() {
        body.push_str(&docx_paragraph(&book.subtitle, Some("Subtitle")));
    }
    if !book.pen_name.is_empty() {
        body.push_str(&docx_paragraph(&format!("by {}", book.pen_name), None));
    }
    for piece in pieces {
        body.push_str(&docx_paragraph(&piece.name, Some("Heading1")));
        for block in blocks(&body_lines(piece)) {
            match block {
                Block::Heading(text) => body.push_str(&docx_paragraph(text, Some("Heading2"))),
                Block::Bullet(text) => body.push_str(&docx_paragraph(&format!("• {text}"), None)),
                Block::Paragraph(text) => body.push_str(&docx_paragraph(text, None)),
            }
        }
    }
    let mut zip = Zip::new();
    zip.add(
        "[Content_Types].xml",
        b"<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>\n<Types xmlns=\"http://schemas.openxmlformats.org/package/2006/content-types\"><Default Extension=\"rels\" ContentType=\"application/vnd.openxmlformats-package.relationships+xml\"/><Default Extension=\"xml\" ContentType=\"application/xml\"/><Override PartName=\"/word/document.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml\"/><Override PartName=\"/word/styles.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml\"/></Types>",
    );
    zip.add(
        "_rels/.rels",
        b"<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>\n<Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\"><Relationship Id=\"rId1\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument\" Target=\"word/document.xml\"/></Relationships>",
    );
    zip.add(
        "word/_rels/document.xml.rels",
        b"<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>\n<Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\"><Relationship Id=\"rId1\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles\" Target=\"styles.xml\"/></Relationships>",
    );
    zip.add(
        "word/styles.xml",
        b"<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>\n<w:styles xmlns:w=\"http://schemas.openxmlformats.org/wordprocessingml/2006/main\"><w:style w:type=\"paragraph\" w:default=\"1\" w:styleId=\"Normal\"><w:name w:val=\"Normal\"/><w:pPr><w:spacing w:after=\"160\" w:line=\"300\" w:lineRule=\"auto\"/></w:pPr><w:rPr><w:rFonts w:ascii=\"Georgia\" w:hAnsi=\"Georgia\"/><w:sz w:val=\"24\"/></w:rPr></w:style><w:style w:type=\"paragraph\" w:styleId=\"Title\"><w:name w:val=\"Title\"/><w:basedOn w:val=\"Normal\"/><w:pPr><w:jc w:val=\"center\"/><w:spacing w:before=\"2400\" w:after=\"240\"/></w:pPr><w:rPr><w:b/><w:sz w:val=\"56\"/></w:rPr></w:style><w:style w:type=\"paragraph\" w:styleId=\"Subtitle\"><w:name w:val=\"Subtitle\"/><w:basedOn w:val=\"Normal\"/><w:pPr><w:jc w:val=\"center\"/></w:pPr><w:rPr><w:i/><w:sz w:val=\"32\"/></w:rPr></w:style><w:style w:type=\"paragraph\" w:styleId=\"Heading1\"><w:name w:val=\"heading 1\"/><w:basedOn w:val=\"Normal\"/><w:pPr><w:keepNext/><w:pageBreakBefore/><w:spacing w:before=\"480\" w:after=\"240\"/><w:outlineLvl w:val=\"0\"/></w:pPr><w:rPr><w:b/><w:sz w:val=\"40\"/></w:rPr></w:style><w:style w:type=\"paragraph\" w:styleId=\"Heading2\"><w:name w:val=\"heading 2\"/><w:basedOn w:val=\"Normal\"/><w:pPr><w:keepNext/><w:spacing w:before=\"320\" w:after=\"160\"/><w:outlineLvl w:val=\"1\"/></w:pPr><w:rPr><w:b/><w:sz w:val=\"30\"/></w:rPr></w:style></w:styles>",
    );
    zip.add(
        "word/document.xml",
        format!(
            "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>\n<w:document xmlns:w=\"http://schemas.openxmlformats.org/wordprocessingml/2006/main\"><w:body>{body}</w:body></w:document>"
        )
        .as_bytes(),
    );
    zip.finish()
}

/// The bytes of the finished file.
pub fn build(
    format: Format,
    book: &BookConfig,
    pieces: &[Piece],
    id: &str,
    cover: Option<&[u8]>,
) -> Vec<u8> {
    match format {
        Format::Markdown => markdown(book, pieces).into_bytes(),
        Format::Text => plain(book, pieces).into_bytes(),
        Format::Epub => epub(book, pieces, id, cover),
        Format::Docx => docx(book, pieces),
    }
}
