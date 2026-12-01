// Images an editor uploads: recognised by their bytes, never by their name. PNG, JPEG, WebP and AVIF are read with
// their width and height (for the post's ImageRef); anything else, SVG included (it can carry script), is refused.

export type SniffedImage = { type: 'png' | 'jpeg' | 'webp' | 'avif'; width: number; height: number };

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const EXTENSION: Record<SniffedImage['type'], string> = { png: 'png', jpeg: 'jpg', webp: 'webp', avif: 'avif' };

// Readers that give -1 past the end, so a file cut short is refused, never misread.
const u8 = (b: Uint8Array, at: number) => (at >= 0 && at < b.length ? b[at]! : -1);
const u16be = (b: Uint8Array, at: number) => (at + 2 <= b.length ? (b[at]! << 8) | b[at + 1]! : -1);
const u16le = (b: Uint8Array, at: number) => (at + 2 <= b.length ? b[at]! | (b[at + 1]! << 8) : -1);
const u24le = (b: Uint8Array, at: number) => (at + 3 <= b.length ? b[at]! | (b[at + 1]! << 8) | (b[at + 2]! << 16) : -1);
const u32be = (b: Uint8Array, at: number) => (at + 4 <= b.length ? ((b[at]! << 24) | (b[at + 1]! << 16) | (b[at + 2]! << 8) | b[at + 3]!) >>> 0 : -1);
const u32le = (b: Uint8Array, at: number) => (at + 4 <= b.length ? (b[at]! | (b[at + 1]! << 8) | (b[at + 2]! << 16) | (b[at + 3]! << 24)) >>> 0 : -1);
const text = (b: Uint8Array, at: number, n: number) => (at + n <= b.length ? String.fromCharCode(...b.subarray(at, at + n)) : '');

function sized(type: SniffedImage['type'], width: number, height: number): SniffedImage | null {
  return width > 0 && height > 0 ? { type, width, height } : null;
}

// PNG: the signature, then the IHDR chunk's width and height.
function png(b: Uint8Array): SniffedImage | null {
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (!signature.every((byte, i) => u8(b, i) === byte) || text(b, 12, 4) !== 'IHDR') return null;
  return sized('png', u32be(b, 16), u32be(b, 20));
}

// The Orientation tag (0x0112) of IFD0 in an Exif block's TIFF data between `start` and `end`; 1 when there is none
// or anything points outside the block.
function exifOrientation(b: Uint8Array, start: number, end: number): number {
  const order = text(b, start, 2);
  if (order !== 'II' && order !== 'MM') return 1;
  const le = order === 'II';
  const r16 = (at: number) => (at + 2 <= end ? (le ? u16le(b, at) : u16be(b, at)) : -1);
  const r32 = (at: number) => (at + 4 <= end ? (le ? u32le(b, at) : u32be(b, at)) : -1);
  if (r16(start + 2) !== 42) return 1;
  const ifd = r32(start + 4);
  const count = ifd < 8 ? -1 : r16(start + ifd);
  for (let i = 0; i < count; i += 1) {
    const entry = start + ifd + 2 + i * 12;
    if (entry + 12 > end) return 1;
    if (r16(entry) === 0x0112) {
      const value = r16(entry + 8);
      return value >= 1 && value <= 8 ? value : 1;
    }
  }
  return 1;
}

// JPEG: the markers after SOI, segment by segment, to the first start of frame (SOF0–SOF15 but DHT, JPG and DAC). An
// Exif orientation of 5 to 8 (a phone's portrait photo stored as landscape pixels) turns the size, as browsers draw it.
function jpeg(b: Uint8Array): SniffedImage | null {
  if (u8(b, 0) !== 0xff || u8(b, 1) !== 0xd8 || u8(b, 2) !== 0xff) return null;
  let orientation = 1;
  let at = 2;
  while (at < b.length) {
    if (u8(b, at) !== 0xff) return null;
    while (u8(b, at + 1) === 0xff) at += 1; // fill bytes
    const marker = u8(b, at + 1);
    if (marker < 0) return null;
    at += 2;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) continue; // markers without a segment
    if (marker === 0xd9 || marker === 0xda) return null; // the end, or the scan, before any frame
    const length = u16be(b, at);
    if (length < 2) return null;
    if (marker === 0xe1 && orientation === 1 && text(b, at + 2, 6) === 'Exif\0\0') {
      orientation = exifOrientation(b, at + 8, Math.min(at + length, b.length));
    }
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      // length (2), precision (1), height (2), width (2)
      const height = u16be(b, at + 3);
      const width = u16be(b, at + 5);
      if (height < 0 || width < 0) return null;
      return orientation >= 5 ? sized('jpeg', height, width) : sized('jpeg', width, height);
    }
    at += length;
  }
  return null;
}

// WebP: a RIFF file whose first chunk is VP8 (lossy), VP8L (lossless) or VP8X (extended, the canvas size).
function webp(b: Uint8Array): SniffedImage | null {
  if (text(b, 0, 4) !== 'RIFF' || text(b, 8, 4) !== 'WEBP') return null;
  const chunk = text(b, 12, 4);
  if (chunk === 'VP8 ') {
    if (u8(b, 23) !== 0x9d || u8(b, 24) !== 0x01 || u8(b, 25) !== 0x2a) return null;
    const width = u16le(b, 26);
    const height = u16le(b, 28);
    return width < 0 || height < 0 ? null : sized('webp', width & 0x3fff, height & 0x3fff);
  }
  if (chunk === 'VP8L') {
    if (u8(b, 20) !== 0x2f || b.length < 25) return null;
    const bits = (b[21]! | (b[22]! << 8) | (b[23]! << 16) | (b[24]! << 24)) >>> 0;
    return sized('webp', (bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1);
  }
  if (chunk === 'VP8X') {
    const width = u24le(b, 24);
    const height = u24le(b, 27);
    return width < 0 || height < 0 ? null : sized('webp', width + 1, height + 1);
  }
  return null;
}

type Box = { type: string; start: number; end: number }; // start: the content, after the header

// The boxes (ISO BMFF) between `from` and `to`; null when one runs past `to` (a file cut short).
function boxes(b: Uint8Array, from: number, to: number): Box[] | null {
  const out: Box[] = [];
  let at = from;
  while (at + 8 <= to) {
    let size = u32be(b, at);
    const type = text(b, at + 4, 4);
    let header = 8;
    if (size === 1) {
      const high = u32be(b, at + 8);
      const low = u32be(b, at + 12);
      if (high !== 0 || low < 0) return null;
      size = low;
      header = 16;
    } else if (size === 0) {
      size = to - at;
    }
    if (size < header || at + size > to) return null;
    out.push({ type, start: at + header, end: at + size });
    at += size;
  }
  return at === to ? out : null;
}

// AVIF: an ftyp box naming the avif (or avis) brand, then the primary item's ispe property (meta → pitm, iprp → ipco,
// ipma); without pitm or ipma, the first ispe.
function avif(b: Uint8Array): SniffedImage | null {
  const top = boxes(b, 0, b.length);
  const ftyp = top?.[0];
  if (!top || !ftyp || ftyp.type !== 'ftyp') return null;
  const brands: string[] = [];
  for (let at = ftyp.start; at + 4 <= ftyp.end; at += 4) if (at !== ftyp.start + 4) brands.push(text(b, at, 4));
  if (!brands.includes('avif') && !brands.includes('avis')) return null;
  const meta = top.find((box) => box.type === 'meta');
  if (!meta) return null;
  const inMeta = boxes(b, meta.start + 4, meta.end); // meta is a full box: version and flags first
  const iprp = inMeta?.find((box) => box.type === 'iprp');
  const inIprp = iprp ? boxes(b, iprp.start, iprp.end) : null;
  const ipco = inIprp?.find((box) => box.type === 'ipco');
  const properties = ipco ? boxes(b, ipco.start, ipco.end) : null;
  if (!properties) return null;

  let ispe = properties.find((box) => box.type === 'ispe');
  const pitm = inMeta?.find((box) => box.type === 'pitm');
  const ipma = inIprp?.find((box) => box.type === 'ipma');
  if (pitm && ipma) {
    const primary = u8(b, pitm.start) === 0 ? u16be(b, pitm.start + 4) : u32be(b, pitm.start + 4);
    const version = u8(b, ipma.start);
    const wide = (u8(b, ipma.start + 3) & 1) === 1;
    let at = ipma.start + 8;
    const count = u32be(b, ipma.start + 4);
    for (let e = 0; e < count && at < ipma.end; e += 1) {
      const item = version < 1 ? u16be(b, at) : u32be(b, at);
      at += version < 1 ? 2 : 4;
      const n = u8(b, at);
      at += 1;
      if (item < 0 || n < 0) return null;
      const indices: number[] = [];
      for (let k = 0; k < n; k += 1) {
        const value = wide ? u16be(b, at) : u8(b, at);
        at += wide ? 2 : 1;
        if (value < 0) return null;
        indices.push(value & (wide ? 0x7fff : 0x7f));
      }
      if (item === primary) {
        const own = indices.map((i) => properties[i - 1]).find((box) => box?.type === 'ispe');
        if (own) ispe = own;
        break;
      }
    }
  }
  if (!ispe) return null;
  // ispe is a full box: version and flags, then width and height
  const width = u32be(b, ispe.start + 4);
  const height = u32be(b, ispe.start + 8);
  return width < 0 || height < 0 || ispe.start + 12 > ispe.end ? null : sized('avif', width, height);
}

/** The image's type and size from its bytes; null for anything that is not a PNG, JPEG, WebP or AVIF. */
export function sniffImage(bytes: Uint8Array): SniffedImage | null {
  return png(bytes) ?? jpeg(bytes) ?? webp(bytes) ?? avif(bytes);
}

const IMAGE_EXTENSION = /\.(?:png|jpe?g|webp|avif|gif|svg)$/i;

/**
 * A file name for an upload: the original's name (an image extension dropped) in lowercase letters, digits and
 * hyphens, at most 60 characters, then the extension of the type its bytes are, never the original's. A name with
 * nothing left is `image`.
 */
export function imageName(original: string, type: SniffedImage['type']): string {
  const stem = String(original)
    .replace(IMAGE_EXTENSION, '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .replace(/æ/g, 'ae')
    .replace(/œ/g, 'oe')
    .replace(/ø/g, 'o')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/, '');
  return `${stem || 'image'}.${EXTENSION[type]}`;
}
