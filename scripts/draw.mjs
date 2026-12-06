/**
 * Draw the README's header in yefimenko.tech's own type, greys and character
 * field. GitHub cannot load a webfont, so the two faces travel as pictures.
 *
 *   node scripts/draw.mjs [path/to/yefimenko.tech]
 *   T=7 node scripts/draw.mjs      # another moment of the field (default 12)
 *
 * Borrows Playwright and the fonts from the site's node_modules (default
 * ../yefimenko.tech), so nothing is installed here.
 *
 * It is drawn twice, light and dark, on a transparent ground: it sits on
 * GitHub's own background rather than as a slightly-off rectangle on it.
 * It renders at 2x; the README gives its display size.
 */
import { createRequire } from 'node:module';
import { mkdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const site = resolve(process.argv[2] ?? '../yefimenko.tech');
const { chromium } = createRequire(`${site}/package.json`)('playwright');

const font = async (pkg, file) =>
  (await readFile(`${site}/node_modules/@fontsource/${pkg}/files/${file}`)).toString('base64');

const xenon = await font('monaspace-xenon', 'monaspace-xenon-latin-400-normal.woff2');
const serif = await font('instrument-serif', 'instrument-serif-latin-400-normal.woff2');

/* The site's greys (src/styles/global.css). */
const themes = {
  light: { fg: '#101010', muted: '#5f5f5f', faint: '#6e6e6e', line: '#e7e7e7', strong: '#d4d4d4' },
  dark: { fg: '#ededed', muted: '#a6a6a6', faint: '#8c8c8c', line: '#1f1f1f', strong: '#333333' },
};

const head = (c) => `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: 'Monaspace Xenon'; src: url(data:font/woff2;base64,${xenon}) format('woff2'); }
@font-face { font-family: 'Instrument Serif'; src: url(data:font/woff2;base64,${serif}) format('woff2'); }
html, body { margin: 0; background: transparent; }
body { font-family: 'Monaspace Xenon', monospace; -webkit-font-smoothing: antialiased; color: ${c.fg}; }
.title { font: 400 1em/1 'Instrument Serif', serif; letter-spacing: -0.01em; }
</style></head>`;

/**
 * The header: the LinkedIn banner (yefimenko.tech's scripts/cards.mjs) at its
 * 4:1, without the room it leaves for the profile photo. Name, role and the
 * site on the left; the character field, boxed and masked as on the site, right.
 */
const T = Number(process.env.T ?? 12);
const W = 1584;
const H = 396;
const header = (c) => `${head(c)}<body style="width:${W}px;height:${H}px;position:relative">
<div style="position:absolute;left:4px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center">
  <div class="title" style="font-size:96px">Viacheslav Yefimenko</div>
  <div style="margin-top:29px;font-size:24px;color:${c.muted}">Software engineer · Python &amp; TypeScript, end to end</div>
  <div style="margin-top:53px;font-size:24px;color:${c.faint}">yefimenko.tech</div>
</div>
<div style="position:absolute;right:4px;top:40px;width:394px;height:${H - 80}px;border:1px solid ${c.line};border-radius:12px;overflow:hidden">
  <canvas style="display:block;width:100%;height:100%;mask-image:radial-gradient(ellipse 50% 50% at 50% 50%,#000 45%,transparent 100%)"></canvas>
</div>
<script>
/* The same field as the site's CharField.astro, one still frame. */
const RAMP = ' \\u00b7.:-+*#';
const FONT = "13px 'Monaspace Xenon', monospace";
const ROW = 18;
window.draw = async (t) => {
  await document.fonts.load(FONT);
  const canvas = document.querySelector('canvas');
  const { width, height } = canvas.getBoundingClientRect();
  canvas.width = width * 2; canvas.height = height * 2;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.font = FONT; ctx.textBaseline = 'middle';
  const cw = ctx.measureText('M').width;
  for (let y = 0; y < Math.ceil(height / ROW); y++) {
    for (let x = 0; x < Math.ceil(width / cw); x++) {
      const v = (Math.sin(x * 0.31 + t * 0.6) +
        Math.sin(y * 0.37 - t * 0.45 + Math.sin(x * 0.11 + t * 0.2) * 2) +
        Math.sin((x - y) * 0.17 + t * 0.3)) / 3;
      const i = Math.floor(((v + 0.3) / 1.35) * RAMP.length);
      if (i <= 0) continue;
      ctx.fillStyle = i >= 3 ? '${c.faint}' : '${c.strong}';
      ctx.fillText(RAMP[Math.min(RAMP.length - 1, i)], x * cw, y * ROW + ROW / 2);
    }
  }
};
</script></body></html>`;

await mkdir('assets', { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });

for (const [name, c] of Object.entries(themes)) {
  await page.setContent(header(c));
  await page.evaluate(() => document.fonts.ready);
  // The moment the site's share images use: a full, balanced field.
  await page.evaluate((t) => window.draw(t), T);
  await page.screenshot({ path: `assets/header-${name}.png`, omitBackground: true });
  console.log(`assets/header-${name}.png`);
}
await browser.close();
