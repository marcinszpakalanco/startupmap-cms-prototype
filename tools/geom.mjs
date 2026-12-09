import { chromium } from 'playwright';
const id = process.argv[2]; const sels = JSON.parse(process.argv[3]);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1728, height: 1200 } });
await p.goto(`http://localhost:4173/?screen=${id}`); await p.waitForTimeout(600);
for (const [name, sel, want] of sels) {
  const r = await p.evaluate((s) => { const el = document.querySelector(s); if (!el) return null; const b = el.getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map((v) => Math.round(v * 10) / 10); }, sel);
  const ok = r && want.every((v, i) => v == null || Math.abs(v - r[i]) <= 0.6);
  console.log((ok ? 'ok  ' : 'BAD ') + name.padEnd(22), 'got', JSON.stringify(r), 'want', JSON.stringify(want));
}
await b.close();
