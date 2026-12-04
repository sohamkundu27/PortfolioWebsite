#!/usr/bin/env node
// Build-time image grading: desaturate, orange duotone wash, grain, faint scanlines.
// Reads public/images/source/*, writes graded JPGs to public/images/graded/*.
// next/image handles responsive AVIF/WebP negotiation at request time from these masters.
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const SRC_DIR = path.join(ROOT, "public", "images", "source");
const OUT_DIR = path.join(ROOT, "public", "images", "graded");

fs.mkdirSync(OUT_DIR, { recursive: true });

const ACCENT = { r: 255, g: 106, b: 26 };
const SHADOW = { r: 8, g: 9, b: 10 };
const TARGET_WIDTH = 1600;

function grainBuffer(width, height) {
  const channels = 4;
  const buf = Buffer.alloc(width * height * channels);
  for (let i = 0; i < buf.length; i += channels) {
    const v = 128 + Math.floor((Math.random() - 0.5) * 36);
    buf[i] = v;
    buf[i + 1] = v;
    buf[i + 2] = v;
    buf[i + 3] = 16; // ~6% alpha baked in, keeps this a faint texture not static
  }
  return sharp(buf, { raw: { width, height, channels } }).png().toBuffer();
}

function scanlineSvg(width, height) {
  const lineEvery = 4;
  let lines = "";
  for (let y = 0; y < height; y += lineEvery) {
    lines += `<rect x="0" y="${y}" width="${width}" height="1" fill="black" opacity="0.07"/>`;
  }
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${lines}</svg>`
  );
}

async function gradeOne(file) {
  const inputPath = path.join(SRC_DIR, file);
  const name = path.parse(file).name;
  const outputPath = path.join(OUT_DIR, `${name}.jpg`);

  const resizedBuf = await sharp(inputPath)
    .rotate()
    .resize({ width: TARGET_WIDTH, withoutEnlargement: true })
    .toBuffer();
  const meta = await sharp(resizedBuf).metadata();
  const w = meta.width;
  const h = meta.height;

  const desaturated = sharp(resizedBuf).modulate({ saturation: 0.32, brightness: 0.98 }).linear(1.05, -8);

  const [grain, scanlines] = await Promise.all([grainBuffer(w, h), scanlineSvg(w, h)]);

  const orangeWash = await sharp({
    create: { width: w, height: h, channels: 4, background: { ...ACCENT, alpha: 0.1 } },
  })
    .png()
    .toBuffer();

  const shadowWash = await sharp({
    create: { width: w, height: h, channels: 4, background: { ...SHADOW, alpha: 0.14 } },
  })
    .png()
    .toBuffer();

  await desaturated
    .composite([
      { input: shadowWash, blend: "multiply" },
      { input: orangeWash, blend: "soft-light" },
      { input: grain, blend: "over" },
      { input: scanlines, blend: "over" },
    ])
    .jpeg({ quality: 82 })
    .toFile(outputPath);

  console.log(`graded ${file} -> ${path.relative(ROOT, outputPath)} (${w}x${h})`);
}

const files = fs.readdirSync(SRC_DIR).filter((f) => /\.(png|jpg|jpeg)$/i.test(f));
for (const f of files) {
  await gradeOne(f);
}
