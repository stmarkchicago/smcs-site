import { readFileSync } from "node:fs";

/** Pixel size of a PNG, JPEG, WebP or SVG file, as the mockups write it on every <img>. */
export function imageSize(path: string): { width: number; height: number } | null {
  const b = readFileSync(path);
  if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47) {
    return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
  }
  if (b.length > 30 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") {
    const chunk = b.toString("ascii", 12, 16);
    if (chunk === "VP8X") return { width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) };
    if (chunk === "VP8 ") return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
    if (chunk === "VP8L") {
      const x = b.readUInt32LE(21);
      return { width: 1 + (x & 0x3fff), height: 1 + ((x >> 14) & 0x3fff) };
    }
  }
  if (b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i < b.length) {
      if (b[i] !== 0xff) {
        i++;
        continue;
      }
      const marker = b[i + 1];
      if (marker === 0xff) {
        i++;
        continue;
      }
      if ([0xc0, 0xc1, 0xc2].includes(marker)) {
        return { height: b.readUInt16BE(i + 5), width: b.readUInt16BE(i + 7) };
      }
      const len = b.readUInt16BE(i + 2);
      i += 2 + len;
    }
  }
  if (b.toString("utf8", 0, 300).includes("<svg")) {
    const s = b.toString("utf8");
    const w = /\swidth="([\d.]+)/.exec(s);
    const h = /\sheight="([\d.]+)/.exec(s);
    if (w && h) return { width: Number(w[1]), height: Number(h[1]) };
    const vb = /viewBox="[\d.\s-]+?([\d.]+)\s+([\d.]+)"/.exec(s);
    if (vb) return { width: Number(vb[1]), height: Number(vb[2]) };
  }
  return null;
}
