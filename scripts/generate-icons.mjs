// Renders the PLACEHOLDER monogram into the PNG icons required by the PWA
// manifest. Re-run after replacing the monogram with the client's logo:
//   node scripts/generate-icons.mjs
import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const BG = "#0b0b0c";
const FG = "#d4b07a";

/** `safe` = fraction of the canvas the glyph may use (maskable icons need ≥ 20% padding). */
const targets = [
  { path: "public/icons/icon-192.png", size: 192, radius: 0.22, safe: 0.62 },
  { path: "public/icons/icon-512.png", size: 512, radius: 0.22, safe: 0.62 },
  { path: "public/icons/icon-maskable-512.png", size: 512, radius: 0, safe: 0.46 },
  { path: "src/app/apple-icon.png", size: 180, radius: 0, safe: 0.6 },
];

const html = ({ size, radius, safe }) => `<!doctype html><html><body style="margin:0;background:transparent">
<div style="width:${size}px;height:${size}px;background:${BG};border-radius:${radius * size}px;display:flex;align-items:center;justify-content:center">
  <span style="font-family:Georgia,'Times New Roman',serif;color:${FG};font-size:${safe * size}px;line-height:1;transform:translateY(4%)">B</span>
</div></body></html>`;

await mkdir(`${root}public/icons`, { recursive: true });
const browser = await chromium.launch();
for (const target of targets) {
  const page = await browser.newPage({ viewport: { width: target.size, height: target.size } });
  await page.setContent(html(target));
  await page.screenshot({ path: `${root}${target.path}`, omitBackground: true });
  await page.close();
  console.log(`✓ ${target.path}`);
}
await browser.close();
