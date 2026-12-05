#!/usr/bin/env node
// One-time script: grabs a representative image per award that has a link.
// For each, try the page's og:image; if there isn't a real one, screenshot
// the page's top section instead. Never run during the build — the output
// is committed to public/awards/ and referenced directly from content.
//
//   node scripts/fetch-award-images.mjs
import { chromium } from "playwright";
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const OUT_DIR = path.join(ROOT, "public", "awards");
const WIDTH = 1200;
const HEIGHT = 630;
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

// LinkedIn post URLs redirect straight to a login wall — there's no public
// preview to fetch, so these skip straight to the typographic cover.
const LOGIN_WALLED_HOSTS = new Set(["linkedin.com", "www.linkedin.com"]);
// og:image URLs that are just a site-wide placeholder icon, not real content.
const GENERIC_OG_IMAGE = [/devpost_social_icon/];
// Judgment calls: the only thing at this link is the author's generic
// Devpost profile (not an event page), and a screenshot of it shows
// Devpost's own nav/login chrome rather than anything about the award —
// a typographic cover reads better than that.
const FORCE_COVER = new Set(["maddata25"]);

// Awards without a link (StartingBlock, Transcend) aren't listed here — they
// always get the generated cover and need no fetch.
const jobs = [
  { id: "maddata25", link: "https://devpost.com/sohamkundu2704" },
  { id: "university-madness", link: "https://business.wisc.edu/centers/weinert/blog/uw-madisons-claimready-takes-home-audience-favorite-award-and-third-place-at-depaul-universitys-pitch-madness-competition/" },
  { id: "badger-launchpad", link: "https://www.linkedin.com/posts/activity-7318765475201458177-FNon?utm_source=share&utm_medium=member_desktop&rcm=ACoAAEtjxmYBxAK3A_LeiJUpVyZJVtaqUvacUvA" },
];

async function ogImage(page, url) {
  try {
    await page.goto(url, { waitUntil: "load", timeout: 25000 });
  } catch {
    // Some pages (Cloudflare JS challenges) never fire a clean "load" event
    // but have already rendered by the time the navigation promise settles.
  }
  await page.waitForTimeout(1200);
  return page.evaluate(() => document.querySelector('meta[property="og:image"]')?.content || null);
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const browser = await chromium.launch();
  const covers = ["startingblock", "transcend"];

  for (const job of jobs) {
    const outFile = path.join(OUT_DIR, `${job.id}.webp`);
    const { hostname } = new URL(job.link);

    if (LOGIN_WALLED_HOSTS.has(hostname)) {
      console.log(`${job.id}: login-walled (${hostname}), using generated cover`);
      covers.push(job.id);
      continue;
    }
    if (FORCE_COVER.has(job.id)) {
      console.log(`${job.id}: link isn't event-specific, using generated cover`);
      covers.push(job.id);
      continue;
    }

    const page = await browser.newPage({ userAgent: UA, viewport: { width: WIDTH, height: HEIGHT } });
    const og = await ogImage(page, job.link);
    const usableOg = og && !GENERIC_OG_IMAGE.some((re) => re.test(og));

    if (usableOg) {
      try {
        const res = await fetch(og);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = Buffer.from(await res.arrayBuffer());
        await sharp(data).resize(WIDTH, HEIGHT, { fit: "cover" }).webp({ quality: 86 }).toFile(outFile);
        console.log(`${job.id}: saved og:image -> ${path.relative(ROOT, outFile)}`);
        await page.close();
        continue;
      } catch (err) {
        console.log(`${job.id}: og:image download failed (${err.message}), falling back to a screenshot`);
      }
    } else if (og) {
      console.log(`${job.id}: og:image is a generic site icon, taking a screenshot instead`);
    } else {
      console.log(`${job.id}: no og:image, taking a screenshot`);
    }

    const shot = await page.screenshot({ clip: { x: 0, y: 0, width: WIDTH, height: HEIGHT } });
    await sharp(shot).webp({ quality: 86 }).toFile(outFile);
    console.log(`${job.id}: saved screenshot -> ${path.relative(ROOT, outFile)}`);
    await page.close();
  }

  await browser.close();
  console.log(`\nGenerated typographic covers needed for: ${covers.join(", ")}`);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
