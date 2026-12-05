//! Fractional positions (spec 0002): base 62 strings compared by byte order,
//! so one item's `position` can be set between two neighbours without touching
//! either. Digits are in ASCII order, which is what makes byte order right.

const DIGITS: &[u8] = b"0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const BASE: usize = DIGITS.len();

fn digit(text: &[u8], at: usize) -> usize {
    text.get(at)
        .and_then(|byte| DIGITS.iter().position(|d| d == byte))
        .unwrap_or(0)
}

/// A position strictly between `before` and `after`. `None` is the open end on
/// that side. Positions made here never end in the digit `0`.
pub fn between(before: Option<&str>, after: Option<&str>) -> String {
    let before = before.unwrap_or("").as_bytes();
    String::from_utf8(midpoint(before, after.map(str::as_bytes))).expect("ascii digits")
}

fn midpoint(before: &[u8], after: Option<&[u8]>) -> Vec<u8> {
    if let Some(after) = after {
        let mut shared = 0;
        while shared < after.len() && digit(before, shared) == digit(after, shared) {
            shared += 1;
        }
        if shared > 0 {
            let mut out = after[..shared].to_vec();
            let rest = before.get(shared..).unwrap_or(&[]);
            out.extend(midpoint(rest, Some(&after[shared..])));
            return out;
        }
    }
    let low = digit(before, 0);
    let high = after.map_or(BASE, |after| digit(after, 0));
    if high - low > 1 {
        return vec![DIGITS[(low + high) / 2]];
    }
    match after {
        Some(after) if after.len() > 1 => vec![after[0]],
        _ => {
            let mut out = vec![DIGITS[low]];
            out.extend(midpoint(before.get(1..).unwrap_or(&[]), None));
            out
        }
    }
}
