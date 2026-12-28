// Regenerates the README screenshots, the social preview and the touch icon
// from a running production build: `node scripts/portfolio-assets.mjs <url>`.
import { chromium, devices } from "@playwright/test";
import { mkdir, readFile, writeFile } from "node:fs/promises";

const base = process.argv[2] ?? "http://localhost:3000";
const RANGE = "from=2026-11-01&to=2026-11-30";
const DESKTOP = { viewport: { width: 1440, height: 900 } };

const SHOTS = [
  { name: "overview-light", path: `/?${RANGE}`, scheme: "light" },
  { name: "overview-dark", path: `/?${RANGE}`, scheme: "dark" },
  {
    name: "overview-commercial",
    path: `/?account=acc-commercial-01&${RANGE}`,
    scheme: "light",
  },
  { name: "usage-history", path: `/usage?${RANGE}`, scheme: "light" },
  {
    name: "overview-mobile",
    path: `/?${RANGE}`,
    scheme: "light",
    device: devices["Pixel 7"],
  },
];

const browser = await chromium.launch();

async function capture({ path, scheme, device = DESKTOP }) {
  const context = await browser.newContext({
    ...device,
    colorScheme: scheme,
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  await page.goto(base + path, { waitUntil: "networkidle" });
  await page.locator(".recharts-surface, table").first().waitFor();
  const image = await page.screenshot();
  await context.close();
  return image;
}

const dataUrl = (type, bytes) =>
  `data:${type};base64,${bytes.toString("base64")}`;

/** Chromium encodes WebP itself, so no image library is needed. */
async function toWebp(png) {
  const page = await browser.newPage();
  const url = await page.evaluate(
    async (source) => {
      const image = new Image();
      image.src = source;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      canvas.getContext("2d").drawImage(image, 0, 0);
      return canvas.toDataURL("image/webp", 0.9);
    },
    dataUrl("image/png", png),
  );
  await page.close();
  return Buffer.from(url.split(",")[1], "base64");
}

async function render(html, width, height, file) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(html, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: file });
  await page.close();
}

await mkdir("screenshots", { recursive: true });
const taken = {};
for (const shot of SHOTS) {
  taken[shot.name] = await capture(shot);
  await writeFile(
    `screenshots/${shot.name}.webp`,
    await toWebp(taken[shot.name]),
  );
}

const font = await readFile(
  "node_modules/geist/dist/fonts/geist-sans/Geist-Variable.woff2",
);
const icon = await readFile("src/app/icon.svg", "utf8");
const mark = dataUrl("image/svg+xml", Buffer.from(icon));

await render(
  `<style>
    @font-face { font-family: Geist; src: url(${dataUrl("font/woff2", font)}); }
    body { margin: 0; width: 1200px; height: 630px; overflow: hidden;
      background: #f4f3ef; color: #171a19; font-family: Geist; position: relative; }
    .text { position: absolute; left: 64px; top: 72px; width: 420px; }
    .brand { display: flex; align-items: center; gap: 16px; font-size: 34px; font-weight: 600; }
    h1 { font-size: 52px; line-height: 1.1; letter-spacing: -0.02em; margin: 56px 0 20px; }
    p { font-size: 24px; line-height: 1.45; color: #4b514f; margin: 0; }
    .note { position: absolute; left: 64px; bottom: 56px; font-size: 19px; color: #4b514f; }
    .shot { position: absolute; left: 540px; top: 88px; width: 900px;
      border-radius: 16px; border: 1px solid #d9d7d0; box-shadow: 0 24px 60px rgb(0 0 0 / 0.14); }
  </style>
  <div class="text">
    <div class="brand"><img src="${mark}" width="52" height="52">Wattline</div>
    <h1>Energy use, made clear</h1>
    <p>Consumption, estimated cost and data quality for homes and businesses.</p>
  </div>
  <div class="note">Independent demonstration. All data is fictional.</div>
  <img class="shot" src="${dataUrl("image/png", taken["overview-light"])}">`,
  1200,
  630,
  "src/app/opengraph-image.png",
);

// iOS rounds the corners itself, so the tile is drawn square.
await render(
  `<body style="margin:0"><img width="180" height="180" style="display:block"
    src="${dataUrl("image/svg+xml", Buffer.from(icon.replace(' rx="7"', "")))}">`,
  180,
  180,
  "src/app/apple-icon.png",
);

await browser.close();
