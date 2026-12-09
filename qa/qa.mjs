// Serenity prototype QA: screenshots of every screen at 1440, 768 and 390 in Light and Dark, an axe-core scan
// against WCAG 2.2 AA, a keyboard pass (every Tab stop shows a focus ring) and a reduced-motion pass.
// A field draws its ring on the box around the input (the TextField Group), so the keyboard pass reads the closest [data-focus-within].
// Run after a build: npm run build && npm run qa   (SCREENS=sign-in,home picks the screens; default: every id in src/App.jsx)
import { chromium } from 'playwright';
import { AxeBuilder } from '@axe-core/playwright';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';

const ids = [...readFileSync('src/App.jsx', 'utf8').matchAll(/^\s+'?([a-z0-9-]+)'?: (?:\(\{ go \}\) =>|\{ seed:|\{ initial:|[A-Z]\(|.*\/\/ \d+\.\d)/gm)].map((m) => m[1]);
const SCREENS = (process.env.SCREENS ? process.env.SCREENS.split(',') : ids);
const WIDTHS = [1440, 768, 390];
const PORT = 4173;
const OUT = 'qa/report';
mkdirSync(OUT, { recursive: true });

// detached, so the whole process group (npx and the vite server under it) stops at the end and frees the port for the next run
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore', detached: true });
await new Promise((r) => setTimeout(r, 3000));
const url = (s, theme = 'light') => `http://localhost:${PORT}/?screen=${s}&theme=${theme}`;
const findings = [];
const browser = await chromium.launch();
try {
  for (const theme of ['light', 'dark']) for (const width of WIDTHS) {
    const ctx = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await ctx.newPage();
    for (const s of SCREENS) {
      await page.goto(url(s, theme));
      await page.waitForLoadState('networkidle');
      await page.screenshot({ path: `${OUT}/${s}-${width}-${theme}.png`, fullPage: true });
      if (width === 1440 || width === 390) {
        const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
        for (const v of r.violations) findings.push({ screen: s, width, theme, rule: v.id, impact: v.impact, help: v.help, nodes: v.nodes.map((n) => n.target.join(' ')).slice(0, 5) });
      }
    }
    await ctx.close();
  }
  const kb = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  for (const s of SCREENS) {
    await kb.goto(url(s));
    await kb.waitForTimeout(600); // an overlay that opens on load (a Dialog) moves focus once its Enter motion ends
    for (let i = 0; i < 8; i++) {
      await kb.keyboard.press('Tab');
      const r = await kb.evaluate(() => { const a = document.activeElement; if (!a || a === document.body) return null; const has = (n) => { const st = getComputedStyle(n); return st.boxShadow !== 'none' || (st.outlineStyle !== 'none' && st.outlineWidth !== '0px'); }; let ring = has(a); for (let n = a.parentElement, k = 0; n && k < 4 && !ring; n = n.parentElement, k += 1) { if (n.hasAttribute('data-focus-within')) ring = has(n); } return { el: a.outerHTML.slice(0, 80), ring }; });
      if (r && !r.ring) findings.push({ screen: s, rule: 'focus-visible', help: 'A focused element shows no focus ring (WCAG 2.2 SC 2.4.7 Focus Visible (AA))', nodes: [r.el] });
    }
  }
  const rm = await (await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })).newPage();
  for (const s of SCREENS) { await rm.goto(url(s)); await rm.screenshot({ path: `${OUT}/${s}-390-reduced-motion.png` }); }
} finally {
  await browser.close();
  try { process.kill(-server.pid); } catch { server.kill(); }
}
writeFileSync(`${OUT}/findings.json`, JSON.stringify(findings, null, 2) + '\n');
console.log(findings.length ? `${findings.length} findings: ${OUT}/findings.json` : `No findings. Screenshots in ${OUT}/`);
process.exit(findings.length ? 1 : 0);
