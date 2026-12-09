import { chromium } from 'playwright';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs=[]; p.on('pageerror', e=>errs.push(e.message)); p.on('console', m=>m.type()==='error'&&errs.push(m.text()));
for (const id of process.argv.slice(2)) { await p.goto(`http://localhost:4173/?screen=${id}`); await p.waitForTimeout(700); await p.screenshot({ path: `/tmp/shots/${id}.png` }); }
console.log(JSON.stringify(errs.slice(0,8))); await b.close();
