import { chromium } from 'playwright';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1728, height: 1200 } });
const errs=[]; p.on('pageerror', e=>errs.push(e.message)); p.on('console', m=>m.type()==='error'&&errs.push(m.text()));
const r = {};
await p.goto('http://localhost:4173/?screen=editor'); await p.waitForTimeout(400);
await p.getByRole('button',{name:'Publish'}).click(); await p.waitForTimeout(350);
r.blocked = await p.getByText('Can’t publish yet').isVisible();
await p.getByRole('button',{name:'Add author'}).click(); await p.waitForTimeout(500);
r.required = await p.getByText('Required to publish').count() === 0; // editor opened instead
await p.keyboard.type('Al'); await p.waitForTimeout(250);
await p.getByRole('option',{name:/Alan Rutledge/}).click(); await p.waitForTimeout(300);
r.author = await p.getByRole('button',{name:/Author: Alan Rutledge/}).isVisible();
// date: pick Dec 15, 10:30am
await p.getByRole('button',{name:/^Date:/}).click(); await p.waitForTimeout(300);
await p.getByRole('button',{name:'December 15, 2026'}).click();
await p.locator('.field-float--time').click(); await p.waitForTimeout(200);
await p.getByRole('option',{name:'10:30am'}).click(); await p.waitForTimeout(200);
await p.getByRole('button',{name:'Apply'}).click(); await p.waitForTimeout(300);
r.date = await p.getByText('Dec 15, 2026, 10:30 AM CET').isVisible();
r.scheduleBtn = await p.getByRole('button',{name:'Schedule'}).isVisible();
// funds
await p.getByRole('button',{name:/^Funds:/}).click(); await p.waitForTimeout(300);
await p.getByRole('option',{name:'AVCF6'}).click(); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
r.funds = await p.locator('.prop:nth-child(3) .badge').count() === 1;
// tags create
await p.getByRole('button',{name:/^Tags:/}).click(); await p.waitForTimeout(300);
await p.keyboard.type('Bio'); await p.waitForTimeout(150);
r.createRow = await p.getByText('Create').isVisible();
await p.keyboard.press('Enter'); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
r.tag = await p.locator('.prop:nth-child(5) .badge', { hasText: 'Bio' }).count() === 1;
// url taken → suggestion
await p.getByRole('button',{name:/^URL:/}).click(); await p.waitForTimeout(200);
await p.keyboard.press('Control+A'); await p.keyboard.type('medvision-update'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
r.taken = await p.getByText('This URL is already used').isVisible();
await p.getByRole('option',{name:/medvision-update-2/}).click(); await p.waitForTimeout(300);
r.url = await p.getByText('/updates/medvision-update-2').isVisible();
// lock
await p.locator('.url-row').hover(); await p.getByRole('button',{name:'Lock URL'}).hover(); await p.waitForTimeout(500);
r.tooltip = await p.getByRole('tooltip').isVisible();
await p.getByRole('button',{name:'Lock URL'}).click(); await p.waitForTimeout(200);
r.locked = await p.getByRole('button',{name:'Unlock URL'}).isVisible();
// publish (scheduled)
await p.getByRole('button',{name:'Schedule'}).click(); await p.waitForTimeout(400);
r.toast = await p.locator('.snackbar').isVisible();
r.statusSched = await p.locator('.toolbar-status').innerText();
await p.screenshot({path:'/tmp/shots/flow1.png'});
// share
await p.getByRole('button',{name:'Post actions'}).click(); await p.waitForTimeout(250);
await p.getByRole('menuitem',{name:/Share with a prospect/}).click(); await p.waitForTimeout(350);
await p.getByRole('switch').click({force:true}); await p.waitForTimeout(300);
await p.getByRole('button',{name:'Copy link'}).click(); await p.waitForTimeout(300);
r.copied = await p.getByText('Link copied').isVisible();
await p.screenshot({path:'/tmp/shots/flow2.png'});
await p.locator('.share-link-text').click(); await p.waitForTimeout(400);
await p.getByLabel('Email').fill('bad@'); await p.getByRole('button',{name:'Read update'}).click(); await p.waitForTimeout(300);
r.emailErr = await p.getByText('Enter a valid email address').isVisible();
await p.getByLabel('Email').fill('tekla@avcf.com'); await p.getByRole('button',{name:'Read update'}).click(); await p.waitForTimeout(400);
r.unlocked = await p.locator('.pros-article h1').isVisible();
console.log(JSON.stringify(r), JSON.stringify(errs));
await b.close();
