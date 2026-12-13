import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {launch} from './browser.mjs';

const browser = await launch();
const errors = [];
try {
  const p = await browser.newPage({viewport:{width:1280,height:800},offline:true});
  p.on('request',r=>{ if (/^https?:/.test(r.url())) errors.push(r.url()) });
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if (m.type()==='error')errors.push(m.text().slice(0,240))});
  const path = resolve('output/Ibrahim-Mustafa-Portfolio.html');
  await p.goto(pathToFileURL(path).href);
  await p.evaluate(()=>document.fonts.ready);
  await p.waitForTimeout(1450);
  assert(await p.evaluate(()=>[...document.fonts].every(f=>f.status==='loaded')));
  assert(await p.locator('.portrait img').evaluate(img=>img.naturalWidth > 1000));
  const [cv] = await Promise.all([p.waitForEvent('download'),p.locator('.actions [download]').click()]);
  assert.equal(cv.suggestedFilename(),'Ibrahim-Mustafa-CV.pdf');
  assert((await readFile(await cv.path())).equals(await readFile('assets/Ibrahim-Mustafa-CV.pdf')));
  await p.locator('.scene').click();
  await p.locator('.primary').click();
  await p.waitForTimeout(1660);
  await p.locator('.card').nth(2).click();
  assert(await p.locator('.build-notes').innerText().then(s=>s.includes('8,007')));
  await p.locator('.example-step').click();
  await p.locator('.back').click();
  await p.locator('#work-heading').waitFor();
  await p.locator('#stop2').click();
  assert((await p.locator('.note-copy').innerText()).includes('Windows'));
  await p.evaluate(()=>scrollTo({top:document.body.scrollHeight,behavior:'instant'}));
  await p.waitForFunction(()=>document.querySelector('.city img').naturalWidth>2000);
  assert.deepEqual(errors, []);
  console.log('Portable file loaded offline. Fonts, artwork, CV, project reader and skyline passed.');
} finally { await browser.close() }
