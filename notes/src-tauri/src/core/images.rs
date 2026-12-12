use std::io::Cursor;

use image::codecs::jpeg::JpegEncoder;
use image::codecs::png::{CompressionType, FilterType, PngEncoder};
use image::{DynamicImage, ImageDecoder, ImageEncoder, ImageReader, Limits};

use crate::error::Error;

/// Keep animated and already compressed formats intact; never enlarge a file.
pub fn compress(bytes: Vec<u8>, mime: &str) -> Result<(Vec<u8>, String), Error> {
    if !matches!(mime, "image/jpeg" | "image/png" | "image/bmp") {
        return Ok((bytes, mime.into()));
    }
    let decode_error = |error: image::ImageError| Error::Io(error.to_string());
    let mut reader = ImageReader::new(Cursor::new(&bytes)).with_guessed_format()?;
    let mut limits = Limits::default();
    limits.max_alloc = Some(128 * 1024 * 1024);
    reader.limits(limits);
    let mut decoder = reader.into_decoder().map_err(decode_error)?;
    let orientation = decoder.orientation().map_err(decode_error)?;
    let mut picture = DynamicImage::from_decoder(decoder).map_err(decode_error)?;
    picture.apply_orientation(orientation);
    if picture.width() > 1600 || picture.height() > 1600 {
        picture = picture.thumbnail(1600, 1600);
    }
    let rgba = picture.to_rgba8();
    let transparent = rgba.pixels().any(|pixel| pixel[3] < 255);
    let mut encoded = Vec::new();
    let output_mime = if transparent {
        PngEncoder::new_with_quality(&mut encoded, CompressionType::Best, FilterType::Adaptive)
            .write_image(
                rgba.as_raw(),
                rgba.width(),
                rgba.height(),
                image::ExtendedColorType::Rgba8,
            )
            .map_err(decode_error)?;
        "image/png"
    } else {
        JpegEncoder::new_with_quality(&mut encoded, 85)
            .encode_image(&picture.to_rgb8())
            .map_err(decode_error)?;
        "image/jpeg"
    };
    if encoded.len() < bytes.len() {
        Ok((encoded, output_mime.into()))
    } else {
        Ok((bytes, mime.into()))
    }
}

/// The picture type the bytes really are, whatever a page or the clipboard called them.
pub fn sniff(bytes: &[u8]) -> Option<&'static str> {
    match image::guess_format(bytes).ok()? {
        image::ImageFormat::Jpeg => Some("image/jpeg"),
        image::ImageFormat::Png => Some("image/png"),
        image::ImageFormat::WebP => Some("image/webp"),
        image::ImageFormat::Gif => Some("image/gif"),
        image::ImageFormat::Bmp => Some("image/bmp"),
        image::ImageFormat::Avif => Some("image/avif"),
        _ => None,
    }
}
