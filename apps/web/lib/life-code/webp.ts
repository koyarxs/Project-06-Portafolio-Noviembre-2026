export const photoLimit = 900_000;
export const photoEdge = 1800;

// The editor renders onto an opaque canvas. Some browsers still include a color profile.
// Rebuild its WebP container with just the visual frame before sending it to the Worker.
export function opaqueWebpFrame(input: Uint8Array) {
  if (input.length < 26 || input.length > photoLimit) return null;
  const data = new DataView(input.buffer, input.byteOffset, input.byteLength);
  let frameStart = 0, frameSize = 0;
  for (let offset = 12; offset < input.length;) {
    if (offset + 8 > input.length) return null;
    const kind = String.fromCharCode(...input.subarray(offset, offset + 4));
    const length = data.getUint32(offset + 4, true);
    const end = offset + 8 + length;
    if (end > input.length || length === 0) return null;
    if (kind === 'VP8 ' || kind === 'VP8L') {
      if (frameStart) return null;
      frameStart = offset;
      frameSize = 8 + length;
    } else if (!['VP8X', 'ICCP', 'EXIF', 'XMP '].includes(kind)) return null;
    offset = end + (length % 2);
  }
  if (!frameStart) return null;
  const output = new Uint8Array(12 + frameSize + (frameSize % 2));
  output.set(input.subarray(0, 12));
  output.set(input.subarray(frameStart, frameStart + frameSize), 12);
  new DataView(output.buffer).setUint32(4, output.length - 8, true);
  return webpSize(output) ? output : null;
}

// Accept a single WebP frame. EXIF, XMP, ICC, animation and unknown chunks are rejected.
export function webpSize(bytes: Uint8Array) {
  if (bytes.length < 26 || bytes.length > photoLimit) return null;
  const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const text = (offset: number) => String.fromCharCode(...bytes.subarray(offset, offset + 4));
  if (text(0) !== 'RIFF' || text(8) !== 'WEBP' || data.getUint32(4, true) + 8 !== bytes.length) return null;
  let width = 0, height = 0, extended = false, alpha = false;
  let canvasWidth = 0, canvasHeight = 0;
  for (let i = 12; i < bytes.length;) {
    if (width || i + 8 > bytes.length) return null;
    const kind = text(i);
    const size = data.getUint32(i + 4, true);
    const start = i + 8;
    i = start + size + (size % 2);
    if (i > bytes.length || !size || (size % 2 && bytes[i - 1] !== 0)) return null;
    if (kind === 'VP8X' && start === 20 && size === 10 && bytes[start] === 16 &&
      bytes[start + 1] === 0 && bytes[start + 2] === 0 && bytes[start + 3] === 0) {
      extended = true;
      canvasWidth = (data.getUint32(start + 4, true) & 0xffffff) + 1;
      canvasHeight = (bytes[start + 7] | bytes[start + 8] << 8 | bytes[start + 9] << 16) + 1;
    } else if (kind === 'ALPH' && extended && !alpha) {
      alpha = true;
    } else if (kind === 'VP8 ' && size >= 10 && !(bytes[start] & 1) &&
      bytes[start + 3] === 0x9d && bytes[start + 4] === 1 && bytes[start + 5] === 0x2a) {
      width = data.getUint16(start + 6, true) & 0x3fff;
      height = data.getUint16(start + 8, true) & 0x3fff;
      if (extended && !alpha) return null;
    } else if (kind === 'VP8L' && size >= 5 && bytes[start] === 0x2f && !alpha) {
      const sizeBits = data.getUint32(start + 1, true);
      if (sizeBits >>> 29) return null;
      width = (sizeBits & 0x3fff) + 1;
      height = ((sizeBits >>> 14) & 0x3fff) + 1;
    } else return null;
  }
  if (extended && (canvasWidth !== width || canvasHeight !== height)) return null;
  return width && height && width <= photoEdge && height <= photoEdge ? { width, height } : null;
}
