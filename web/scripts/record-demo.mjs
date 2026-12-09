#!/usr/bin/env node
// Records the judges' demo video, scene by scene, on the timecodes of docs/demo-video-script.md,
// so the voice-over recorded from that script lines up without editing.
//
//   cd web
//   npm i --no-save playwright-core        # once; drives the Google Chrome already installed
//   npm run build && npm run start          # production server; stop any `next dev` first (they share .next)
//   node scripts/record-demo.mjs            # in a second terminal -> ../demo-video/actuary-demo.mp4
//
// Env: BASE_URL (default http://localhost:3000), OUT (mp4 path), DEMO_URL (link on the end card),
//      SCENES (8 scene lengths, see NOMINAL), REHEARSE=1 (run the scenes, record nothing),
//      HEADED=1 (show the browser window).
// Needs Google Chrome and ffmpeg. Frames come from the Chrome DevTools screencast and ffmpeg encodes
// them to H.264: Playwright's own recordVideo is VP8 at 1 Mbit/s, too soft for small figures.

import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const OUT = resolve(process.env.OUT ?? fileURLToPath(new URL("../../demo-video/actuary-demo.mp4", import.meta.url)));
const DEMO_URL = process.env.DEMO_URL ?? "github.com/0xNaezo/CMC_hackathon";
const REHEARSE = process.env.REHEARSE === "1";
const HEADED = process.env.HEADED === "1";
const FPS = 30;
// 1536x864 CSS px at 1.25x = a 1920x1080 frame, with text 25% larger than a 1:1 1080p capture
const VIEW = { width: 1536, height: 864 };
const DPR = 1.25;
const PEPE = 24478;
// the "2024–25 new narratives" preset of PortfolioBuilder.tsx, in its order (the API cache key)
const NARRATIVES = "24478,23095,28752,22861,29210,30171";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);

// Headless Chrome draws no mouse pointer, so the page draws one. Also hides the Next.js dev badge.
const PAGE_SETUP = `
addEventListener("load", () => {
  const style = document.createElement("style");
  style.textContent = "nextjs-portal{display:none!important}";
  document.head.append(style);
  const c = document.createElement("div");
  c.id = "demo-cursor";
  c.innerHTML = '<svg width="26" height="26" viewBox="0 0 24 24"><path d="M3 2l17 9.5-7.2 1.8L9.6 21z" fill="#141414" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
  c.style.cssText = "position:fixed;left:-3px;top:-2px;z-index:2147483647;pointer-events:none;transform:translate(" + (sessionStorage.demoCursor || "768px,432px") + ")";
  document.body.append(c);
  addEventListener("mousemove", (e) => {
    if (!c.isConnected) document.body.append(c);
    const xy = e.clientX + "px," + e.clientY + "px";
    c.style.transform = "translate(" + xy + ")";
    sessionStorage.demoCursor = xy;
  }, true);
  addEventListener("mousedown", () => c.firstChild.animate([{ scale: 1 }, { scale: 0.78 }, { scale: 1 }], 260), true);
});`;

/** Pipes the DevTools screencast into ffmpeg at a constant frame rate, repeating the last frame while nothing repaints. */
async function startRecorder(page) {
  mkdirSync(dirname(OUT), { recursive: true });
  const ff = spawn(
    "ffmpeg",
    ["-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(FPS), "-i", "-",
     "-vf", "scale=1920:1080:flags=lanczos,format=yuv420p", "-c:v", "libx264", "-preset", "veryfast", "-crf", "16", "-movflags", "+faststart", OUT],
    { stdio: ["pipe", "inherit", "inherit"] },
  );
  const exited = new Promise((ok, fail) => {
    ff.on("error", fail);
    ff.on("close", (code) => (code === 0 ? ok() : fail(new Error(`ffmpeg exited with ${code}`))));
  });
  const cdp = await page.context().newCDPSession(page);
  let last = null;
  let written = 0;
  cdp.on("Page.screencastFrame", ({ data, sessionId }) => {
    last = Buffer.from(data, "base64");
    cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
  });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: 1920, maxHeight: 1080 });
  while (!last) await sleep(10);
  const begin = Date.now();
  const pump = () => {
    const due = Math.floor(((Date.now() - begin) / 1000) * FPS);
    for (; written < due; written++) ff.stdin.write(last);
  };
  const timer = setInterval(pump, 1000 / FPS / 2);
  return {
    async stop() {
      pump();
      clearInterval(timer);
      await cdp.send("Page.stopScreencast").catch(() => {});
      ff.stdin.end();
      await exited;
    },
  };
}

const browser = await chromium.launch({ channel: "chrome", headless: !HEADED });
const context = await browser.newContext({ viewport: VIEW, deviceScaleFactor: DPR, reducedMotion: "no-preference" });
await context.addInitScript(PAGE_SETUP);
const page = await context.newPage();
page.setDefaultTimeout(15_000);

// ---- helpers -------------------------------------------------------------------------------

let mx = VIEW.width / 2;
let my = VIEW.height / 2;
let HEAD = 0; // height of the sticky site header, measured after load: scrolls land below it
/** Moves the pointer along an eased path, so it reads as a hand on a mouse rather than a teleport. */
async function glide(x, y, ms = 700) {
  const n = Math.max(1, Math.round(ms / 16));
  const [x0, y0] = [mx, my];
  for (let i = 1; i <= n; i++) {
    const e = ease(i / n);
    await page.mouse.move(x0 + (x - x0) * e, y0 + (y - y0) * e);
    await sleep(16);
  }
  [mx, my] = [x, y];
}
async function hover(loc, ms = 700, fx = 0.5, fy = 0.5) {
  let b = await loc.boundingBox();
  if (!b) throw new Error(`not visible: ${loc}`);
  if (b.y < HEAD || b.y + Math.min(b.height, 300) > VIEW.height) {
    // off screen: bring it to the middle first
    await scrollTo(loc, 700, Math.max(60, (VIEW.height - Math.min(b.height, VIEW.height - 120)) / 2));
    b = await loc.boundingBox();
  }
  await glide(b.x + b.width * fx, b.y + b.height * fy, ms);
}
async function click(loc, ms = 700) {
  await hover(loc, ms);
  await page.mouse.down();
  await page.mouse.up();
}
/** Eased scroll to a locator (its top lands `offset` px below the viewport top) or to an absolute y. */
async function scrollTo(target, ms = 1200, offset = HEAD + 24) {
  const y = typeof target === "number" ? target : await target.evaluate((el, o) => el.getBoundingClientRect().top + scrollY - o, offset);
  await page.evaluate(
    ([y1, ms]) =>
      new Promise((done) => {
        const y0 = scrollY;
        const t0 = performance.now();
        const step = (now) => {
          const k = Math.min(1, (now - t0) / ms);
          scrollTo(0, y0 + (y1 - y0) * (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2));
          k < 1 ? requestAnimationFrame(step) : done();
        };
        requestAnimationFrame(step);
      }),
    [y, ms],
  );
}
const nav = (name) => page.getByRole("navigation", { name: "Main" }).getByRole("link", { name, exact: true });

let t0 = 0;
const now = () => (Date.now() - t0) / 1000;
const mmss = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}`;
// Scene boundaries of docs/demo-video-script.md. SCENES="11.9,15.7,..." (8 lengths in seconds, e.g. the
// voice-over clips plus a little air) stretches or squeezes each scene, and every at() inside it with it.
const NOMINAL = [0, 13, 27, 47, 61, 86, 99, 115, 122];
const LENGTHS = process.env.SCENES?.split(",").map(Number);
if (LENGTHS && (LENGTHS.length !== 8 || LENGTHS.some((x) => !(x > 0)))) throw new Error("SCENES needs 8 positive lengths in seconds");
const BOUNDS = LENGTHS ? LENGTHS.reduce((b, x) => [...b, b.at(-1) + x], [0]) : NOMINAL;
const starts = [];
let map = (sec) => sec;
/** Waits for a timecode of the script (mapped onto this run's scene lengths); a step already late just runs. */
async function at(sec) {
  const left = map(sec) - now();
  if (left > 0) await sleep(left * 1000);
}
async function scene(name, end, fn) {
  const i = NOMINAL.indexOf(end);
  const [n0, a0, a1] = [NOMINAL[i - 1], BOUNDS[i - 1], BOUNDS[i]];
  map = (sec) => a0 + ((sec - n0) * (a1 - a0)) / (end - n0);
  const start = now();
  starts.push(Number(start.toFixed(2)));
  await fn();
  if (now() > a1) console.warn(`  ! ${name} overran its end ${mmss(a1)} by ${(now() - a1).toFixed(1)} s`);
  await at(end);
  console.log(`${mmss(start)}–${mmss(now())}  ${name}`);
}

// ---- warm-up, not recorded: server caches, the live CMC proxy, big bundles -----------------

console.log(`warming up ${BASE}`);
await page.goto(`${BASE}/certificate/${PEPE}`);
await page.getByText(/Alive, fetched live|Frozen snapshot/).waitFor();
await page.goto(`${BASE}/graveyard`);
await page.locator("tbody tr.cursor-pointer").first().waitFor();
await page.request.get(`${BASE}/api/og/certificate/${PEPE}`);
await page.request.get(`${BASE}/api/cmc/coins?ids=${NARRATIVES}`);
await page.goto(BASE);
await page.getByRole("heading", { level: 1 }).waitFor();
await page.evaluate(() => document.fonts.ready);
HEAD = await page.locator("header").first().evaluate((h) => (getComputedStyle(h).position === "sticky" ? h.offsetHeight : 0));
await page.mouse.move(mx, my);
await sleep(800);

const recorder = REHEARSE ? null : await startRecorder(page);
t0 = Date.now();
console.log(REHEARSE ? "rehearsal, nothing is recorded" : `recording -> ${OUT}`);

// ---- 1. Hook · 0:00–0:13 -------------------------------------------------------------------
await scene("1. Hook", 13, async () => {
  const table = page.locator("figure").first();
  await at(1);
  await hover(table.locator("figcaption"), 1200);
  const rows = table.locator("tbody tr");
  for (let i = 0; i < (await rows.count()); i++) {
    await hover(rows.nth(i), 450, 0.3);
    await sleep(350);
  }
  await at(8.5);
  const h1 = page.getByRole("heading", { level: 1 });
  await hover(h1, 900, 0.05, 0.3);
  await hover(h1, 2200, 0.9, 0.75);
});

// ---- 2. Why only CMC · 0:13–0:27 -----------------------------------------------------------
await scene("2. Why CMC", 27, async () => {
  const nums = page.locator("p.prose-ledger").first().locator(".num");
  await hover(nums.nth(0), 900);
  await at(16.5);
  await hover(nums.nth(1), 900);
  await at(20);
  await hover(page.locator("#hero-search"), 900, 0.3); // also loads the coin directory for scene 5
  await at(23);
  await hover(page.getByLabel("Live CoinMarketCap figures"), 1000, 0.35);
});

// ---- 3. Survival curve and Lindy · 0:27–0:47 -----------------------------------------------
await scene("3. Survival + Lindy", 47, async () => {
  await scrollTo(page.locator("#survival"), 1400);
  // hover the Kaplan–Meier curve at 1, 3 and 5 years (plot margins and x-domain as in SurvivalCurve.tsx)
  const svg = await page.locator('#survival svg[aria-label="Kaplan–Meier survival curves"]').boundingBox();
  const xAt = (years) => svg.x + 44 + ((svg.width - 62) * years) / 13;
  const yMid = svg.y + 18 + (svg.height - 56) * 0.45;
  await glide(xAt(0.1), yMid, 900);
  await glide(xAt(1), yMid, 900);
  await at(32);
  await glide(xAt(3), yMid, 1100);
  await at(34.5);
  await glide(xAt(5), yMid, 1100);
  await at(37.5);
  await scrollTo(page.locator("#age"), 1200);
  const bars = page.locator('#age svg[aria-label="Annual probability of death by age"] g:has(> rect + line)');
  await hover(bars.nth(0), 900, 0.5, 0.6);
  await at(41.5);
  await hover(bars.nth(5), 1000, 0.5, 0.6);
  await at(44);
  const stables = page.getByText("Leave out stablecoins & wrapped tokens");
  await click(stables, 900);
  await sleep(1200);
  await click(stables, 300);
});

// ---- 4. Listing year and zombies · 0:47–1:01 -----------------------------------------------
await scene("4. Vintage + zombies", 61, async () => {
  await scrollTo(page.locator("#vintage"), 1200);
  await hover(page.locator("#vintage tr", { hasText: "2018" }).first(), 900, 0.15);
  await at(52);
  await hover(page.locator("#vintage tr", { hasText: "2023" }).first(), 900, 0.15);
  await at(54.5);
  await scrollTo(page.locator("#zombies"), 1200);
  await hover(page.locator("#zombies h2"), 900, 0.4);
  await at(57.5);
  await hover(page.locator("#zombies tbody tr").first(), 1000, 0.3);
});

// ---- 5. Certificate · 1:01–1:26 ------------------------------------------------------------
await scene("5. Certificate", 86, async () => {
  // load the share card (the PNG /api/og/certificate/[id] renders for X) now, show it later
  await page.evaluate((src) => {
    const d = document.createElement("div");
    d.id = "demo-og";
    d.style.cssText = "position:fixed;inset:0;z-index:2147483646;display:flex;align-items:center;justify-content:center;background:rgba(20,20,20,.45);opacity:0;transition:opacity .4s;pointer-events:none";
    const img = new Image();
    img.src = src;
    img.style.cssText = "width:min(1000px,78vw);box-shadow:0 24px 64px rgba(0,0,0,.4)";
    d.append(img);
    document.body.append(d);
    window.demoOgReady = img.decode();
  }, `/api/og/certificate/${PEPE}`);
  await scrollTo(0, 1300);
  const search = page.locator("#hero-search");
  await click(search, 800);
  await page.keyboard.type("PEPE", { delay: 170 });
  const option = page.getByRole("option").first();
  await option.waitFor();
  await hover(option, 600, 0.25);
  await sleep(300);
  await click(option, 200);
  const stamp = page.getByText(/Alive, fetched live|Frozen snapshot/);
  await stamp.waitFor();
  if ((await stamp.textContent()).startsWith("Frozen")) console.warn("  ! live CMC call failed: the certificate shows the frozen snapshot");
  await at(68.5);
  const odds = page.locator("article .figure");
  for (let i = 0; i < 3; i++) {
    await hover(odds.nth(i), 700);
    await sleep(700);
  }
  await at(72.5);
  await scrollTo(page.getByText("What moves its risk"), 1100, 140);
  await hover(page.getByText("What moves its risk"), 700);
  await hover(page.locator("article ul").first(), 1000, 0.4, 0.7);
  await at(76);
  const twins = page.locator('article a[href^="/graveyard?q="]');
  await hover(page.getByText("Dead twins", { exact: true }), 700);
  for (let i = 0; i < Math.min(3, await twins.count()); i++) await hover(twins.nth(i), 600, 0.3);
  await at(79);
  await scrollTo(page.getByRole("link", { name: "Share on X" }), 800, 500);
  await hover(page.getByRole("link", { name: "Share on X" }), 700);
  await page.evaluate(async () => {
    await window.demoOgReady;
    document.getElementById("demo-og").style.opacity = "1";
  });
  await at(83);
  await page.evaluate(() => {
    const d = document.getElementById("demo-og");
    d.style.opacity = "0";
    setTimeout(() => d.remove(), 450);
  });
  await scrollTo(0, 600);
  await click(page.getByRole("tab", { name: "Portfolio mortality quote" }), 600);
  const quoted = page.waitForResponse((r) => r.url().includes(`/api/cmc/coins?ids=${NARRATIVES}`));
  await click(page.getByRole("button", { name: /new narratives/ }), 600);
  await quoted.catch(() => console.warn("  ! portfolio quote did not load"));
});

// ---- 6. Graveyard · 1:26–1:39 --------------------------------------------------------------
await scene("6. Graveyard", 99, async () => {
  await click(nav("Graveyard"), 700);
  const input = page.getByLabel("Search the graveyard");
  await input.waitFor();
  await scrollTo(input, 900, 200);
  await click(input, 600);
  await page.keyboard.type("BitConnect", { delay: 110 });
  const row = page.locator("tbody tr.cursor-pointer", { hasText: /BCC/ }).first();
  await row.waitFor();
  await at(91.5);
  await click(row, 800);
  const modal = page.getByRole("dialog");
  await modal.waitFor();
  await hover(modal.getByRole("heading").first(), 900);
  await at(98.2);
  await page.keyboard.press("Escape");
});

// ---- 7. Receipts · 1:39–1:55 ---------------------------------------------------------------
await scene("7. Receipts", 115, async () => {
  await scrollTo(0, 800);
  await click(nav("Findings"), 600);
  await page.getByRole("heading", { level: 1 }).waitFor();
  await at(101.5);
  await click(page.locator("figure").first().getByTitle("Show the CoinMarketCap API call behind this number"), 900);
  const drawer = page.getByRole("dialog", { name: "Data provenance" });
  await drawer.waitFor();
  await hover(drawer.locator("code").first(), 800);
  await at(104);
  await hover(drawer.getByText("sha256", { exact: true }).first(), 800, 0.5);
  await sleep(600);
  await hover(drawer.locator("dd[title]").first(), 900, 0.4);
  await at(107);
  await drawer.locator("aside").evaluate((el) => el.scrollBy({ top: 320, behavior: "smooth" }));
  await at(109.5);
  await page.keyboard.press("Escape");
  await scrollTo(page.locator("#receipts"), 1600);
  await hover(page.locator("#receipts table"), 900, 0.4);
});

// ---- 8. End card · 1:55–2:02 ---------------------------------------------------------------
await scene("8. End card", 122, async () => {
  await scrollTo(0, 1400);
  await page.evaluate((url) => {
    document.getElementById("demo-cursor")?.remove();
    const d = document.createElement("div");
    d.className = "bg-paper";
    d.style.cssText = "position:fixed;inset:0;z-index:2147483646;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px;opacity:0;transition:opacity .8s";
    const line = (cls, css, text) => {
      const e = document.createElement("div");
      e.className = cls;
      e.style.cssText = css;
      e.textContent = text;
      d.append(e);
    };
    line("headline", "font-size:104px;letter-spacing:.08em;line-height:1", "Actuary");
    line("", "font-size:30px", "Life tables for crypto, built on CoinMarketCap");
    line("num", "font-size:22px;opacity:.7", `${url}  ·  #BuildwithCMC`);
    document.body.append(d);
    requestAnimationFrame(() => (d.style.opacity = "1"));
  }, DEMO_URL);
});

await recorder?.stop();
await browser.close();
if (recorder) {
  // where each scene really started, for laying the voice-over clips
  writeFileSync(OUT.replace(/\.mp4$/, "") + ".scenes.json", JSON.stringify({ starts, end: Number(now().toFixed(2)) }) + "\n");
  console.log(`saved ${OUT}`);
}
