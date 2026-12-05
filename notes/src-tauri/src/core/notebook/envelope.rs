//! The fixed header of every sealed file (spec 0002): `NTBL`, the layout
//! version, what kind of file it is, and which key sealed it. The header is
//! plain but authenticated: the seal covers its exact bytes.

use crate::error::Error;

pub const MAGIC: &[u8; 4] = b"NTBL";
pub const ENVELOPE_VERSION: u16 = 1;
pub const HEADER_LEN: usize = 4 + 2 + 1 + 2;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum FileKind {
    Snapshot = 1,
    Update = 2,
    Blob = 3,
    Tombstone = 4,
}

impl FileKind {
    fn from_byte(byte: u8) -> Option<Self> {
        match byte {
            1 => Some(Self::Snapshot),
            2 => Some(Self::Update),
            3 => Some(Self::Blob),
            4 => Some(Self::Tombstone),
            _ => None,
        }
    }
}

#[derive(Clone, Copy, Debug)]
pub struct Header {
    pub kind: FileKind,
    pub key_id: u16,
}

impl Header {
    pub fn to_bytes(self) -> [u8; HEADER_LEN] {
        let mut out = [0u8; HEADER_LEN];
        out[..4].copy_from_slice(MAGIC);
        out[4..6].copy_from_slice(&ENVELOPE_VERSION.to_be_bytes());
        out[6] = self.kind as u8;
        out[7..9].copy_from_slice(&self.key_id.to_be_bytes());

        out
    }

    /// Reads the header and returns it with the sealed body that follows.
    pub fn split(file: &[u8]) -> Result<(Header, &[u8], &[u8]), Error> {
        if file.len() < HEADER_LEN || &file[..4] != MAGIC {
            return Err(Error::Damaged);
        }
        let version = u16::from_be_bytes([file[4], file[5]]);
        let kind = FileKind::from_byte(file[6]).ok_or(Error::Damaged)?;
        if version != ENVELOPE_VERSION {
            return Err(Error::Damaged);
        }
        let key_id = u16::from_be_bytes([file[7], file[8]]);
        let (head, body) = file.split_at(HEADER_LEN);

        Ok((Header { kind, key_id }, head, body))
    }
}
