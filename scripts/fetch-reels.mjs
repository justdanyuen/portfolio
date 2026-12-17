// Pulls the latest Instagram reels from a Behold JSON feed (https://behold.so)
// and saves them for the Music page's "Instagram Reels" section.
//
// Why at build time: the site is a static export, so there is no server to
// fetch on request. Running here also means visitors never hit Behold (the
// free plan allows 1,200 feed requests a month; a daily build uses ~30), and
// covers are downloaded into the site so no third-party image link can expire.
//
// Writes (both gitignored, regenerated on every build):
//   app/music/reels.generated.json      – [{ url, title, series?, caption?, cover }]
//   public/images/reels-feed/<id>.webp  – cover images
//
// Usage: BEHOLD_FEED_URL=https://feeds.behold.so/<id> npm run reels
// Without BEHOLD_FEED_URL, or if anything fails, it leaves the previous output
// alone and exits 0, so the page falls back to the hand-picked list in
// app/music/content.ts and the build never breaks because of Instagram.

import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const FEED_URL = process.env.BEHOLD_FEED_URL;
const OUT_JSON = path.resolve("app/music/reels.generated.json");
const COVER_DIR = path.resolve("public/images/reels-feed");

// The reel grid shows 5 cards (2-up on phones, one row on desktop)
const MAX_REELS = 5;
const COVER_WIDTH = 540; // cards render ~19vw wide; enough for 2x displays
const TITLE_MAX = 40;

// Card text from the caption's first line (Behold already strips hashtags):
//   "12 DAYS OF ACAPPELLA DAY 3 ☃️ White Christmas arr. by @x for @y"
//     -> series "12 Days of Acappella · Day 3", title "White Christmas"
//   "if you change your mind….. @remiwolf"
//     -> no series, title "if you change your mind"
// The untouched caption is kept too, for the card's hover tooltip.
const SMALL_WORDS = new Set(["of", "the", "a", "an", "and", "in", "on", "for", "to"]);

function titleCase(text) {
  return text
    .toLowerCase()
    .split(" ")
    .map((w, i) =>
      i > 0 && SMALL_WORDS.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)
    )
    .join(" ");
}

function shorten(text) {
  return text.length > TITLE_MAX
    ? `${text.slice(0, TITLE_MAX - 1).trimEnd()}…`
    : text;
}

function textFrom(post) {
  const caption = (post.prunedCaption || post.caption || "").trim();
  let line =
    caption
      .split("\n")
      .map((l) => l.trim())
      .find(Boolean) ?? "";

  // Drop emoji (and the joiners/variation selectors that build them)
  line = line
    .replace(/[\p{Extended_Pictographic}\u200d\ufe0f]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

  // An all-caps series tag ending in "DAY <n>" becomes the series label
  let series;
  const match = line.match(/^([A-Z0-9 ]*?)\s*\bDAY ([\d.]+)\s+(.*)$/);
  if (match) {
    series = match[1]
      ? `${titleCase(match[1].trim())} · Day ${match[2]}`
      : `Day ${match[2]}`;
    line = match[3];
  }

  // Keep the song name (and any " - " subtitle): cut at credits or mentions
  line = line
    .split(/\s+(?:arr\.|opb\.|by\b|ft\.|feat\.)|\s*@/i)[0]
    .replace(/\s+-\s+/g, " – ")
    .replace(/[.…\s]+$/, "")
    .trim();

  return {
    title: line ? shorten(line) : "Watch on Instagram",
    ...(series && { series }),
    ...(caption && { caption }),
  };
}

async function main() {
  if (!FEED_URL) {
    console.log("[reels] BEHOLD_FEED_URL not set; using the hand-picked reels.");
    return;
  }

  const res = await fetch(FEED_URL);
  if (!res.ok) throw new Error(`feed request failed: HTTP ${res.status}`);
  const feed = await res.json();

  const reels = (feed.posts ?? [])
    .filter((p) => p.mediaType === "VIDEO" && p.isReel !== false)
    .slice(0, MAX_REELS);

  if (reels.length === 0) {
    console.warn("[reels] feed has no reels; keeping the previous output.");
    return;
  }

  // Download every cover first, so a failure leaves the old output untouched
  const items = [];
  const covers = [];
  for (const post of reels) {
    const src =
      post.sizes?.large?.mediaUrl ||
      post.sizes?.medium?.mediaUrl ||
      post.thumbnailUrl;
    let cover;
    if (src) {
      const img = await fetch(src);
      if (!img.ok) throw new Error(`cover for ${post.id}: HTTP ${img.status}`);
      const buf = Buffer.from(await img.arrayBuffer());
      const webp = await sharp(buf)
        .resize({ width: COVER_WIDTH, withoutEnlargement: true })
        .webp({ quality: 78 })
        .toBuffer();
      const name = `${post.id}.webp`;
      covers.push({ name, webp });
      cover = `/images/reels-feed/${name}`;
    }
    items.push({ url: post.permalink, ...textFrom(post), cover });
  }

  await rm(COVER_DIR, { recursive: true, force: true });
  await mkdir(COVER_DIR, { recursive: true });
  for (const { name, webp } of covers) {
    await writeFile(path.join(COVER_DIR, name), webp);
  }
  await writeFile(OUT_JSON, JSON.stringify(items, null, 2) + "\n");
  console.log(`[reels] saved ${items.length} reels from Behold.`);
}

main().catch((err) => {
  console.warn(`[reels] ${err.message}; keeping the previous output.`);
});
