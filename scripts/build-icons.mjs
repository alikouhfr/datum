import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

// Datum app icon: signal-orange tile + the framed BrandMark glyph (square frame,
// measured pyramid, baseline). One geometry source, rendered to every surface asset.
const GLYPH = `<rect x="76" y="76" width="360" height="360" fill="none" stroke="#12160F" stroke-width="30"/><path d="M256 140 L352 318 H160 Z" fill="#12160F"/><path d="M128 368 H384" stroke="#12160F" stroke-width="30"/>`;
const ORANGE = "#DE5120";

const svgRounded = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512"><rect width="512" height="512" rx="72" fill="${ORANGE}"/>${GLYPH}</svg>`;
const svgSquare = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512"><rect width="512" height="512" fill="${ORANGE}"/>${GLYPH}</svg>`;
const svgMaskable = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512"><rect width="512" height="512" fill="${ORANGE}"/><g transform="translate(256 256) scale(0.74) translate(-256 -256)">${GLYPH}</g></svg>`;
// Below 48 px the frame crowds the triangle, so the small optical variant drops it and
// thickens the pyramid + baseline. Used for the 16/32 favicon layers and icon-32.png.
const svgSmall = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512"><rect width="512" height="512" rx="72" fill="${ORANGE}"/><path d="M256 104 L396 344 H116 Z" fill="#12160F"/><path d="M100 392 H412" stroke="#12160F" stroke-width="38"/></svg>`;

const root = path.resolve(import.meta.dir, "..");
const apps = ["client", "dashboard"];
const render = async (svg, size) => sharp(Buffer.from(svg), { density: 384 }).resize(size, size).png().toBuffer();

const sample = await render(svgRounded, 16);
console.log("sample bytes", sample.length, "size", (await sharp(sample).metadata()).width);

const icoFromPngs = (pngs) => {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(pngs.length, 4);
  const entries = [];
  let offset = 6 + pngs.length * 16;
  for (const { size, data } of pngs) {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0);
    entry.writeUInt8(size >= 256 ? 0 : size, 1);
    entry.writeUInt8(0, 2);
    entry.writeUInt8(0, 3);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(data.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += data.length;
    entries.push(entry);
  }
  return Buffer.concat([header, ...entries, ...pngs.map((p) => p.data)]);
};

for (const app of apps) {
  const pub = path.join(root, "apps", app, "public");
  const appDir = path.join(root, "apps", app, "src", "app");
  await mkdir(pub, { recursive: true });
  await writeFile(path.join(pub, "icon.svg"), svgRounded);
  await writeFile(path.join(pub, "icon-32.png"), await render(svgSmall, 32));
  await writeFile(path.join(pub, "icon-192.png"), await render(svgRounded, 192));
  await writeFile(path.join(pub, "icon-512.png"), await render(svgRounded, 512));
  await writeFile(path.join(pub, "icon-maskable-512.png"), await render(svgMaskable, 512));
  await writeFile(path.join(pub, "apple-touch-icon.png"), await render(svgSquare, 180));
  const pngs = [
    { size: 16, data: await render(svgSmall, 16) },
    { size: 32, data: await render(svgSmall, 32) },
    { size: 48, data: await render(svgRounded, 48) },
  ];
  await writeFile(path.join(appDir, "favicon.ico"), icoFromPngs(pngs));
}

const brand = path.join(root, "docs", "brand");
await mkdir(brand, { recursive: true });
await writeFile(path.join(brand, "datum-icon.svg"), svgRounded);
await writeFile(path.join(brand, "datum-icon-small.svg"), svgSmall);
await writeFile(path.join(brand, "datum-icon-maskable.svg"), svgMaskable);
await writeFile(path.join(brand, "datum-icon-512.png"), await render(svgRounded, 512));
await writeFile(path.join(brand, "datum-icon-maskable-512.png"), await render(svgMaskable, 512));
console.log("icons written for", apps.join(", "), "+ docs/brand");
