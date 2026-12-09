// Screenshot each scenario at the Figma frame size (1728 × 1200) and put it next to the Figma export.
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
const pairs = (process.argv[2] || '').split(',').filter(Boolean);
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1728, height: 1200 }, deviceScaleFactor: 1 });
const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
for (const pair of pairs) {
  const [id, ref] = pair.split(':');
  await p.goto(`http://localhost:4173/?screen=${id}`); await p.waitForTimeout(700);
  await p.mouse.move(5, 1195); await p.addStyleTag({ content: '.caret{animation:none!important;opacity:1!important}' });
  await p.screenshot({ path: `/home/claude/figspec/cmp/${id}.png` });
}
await b.close();
console.log(JSON.stringify(errs));
