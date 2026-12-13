import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {launch} from './browser.mjs';

const browser = await launch();
const site = process.env.TEST_URL || pathToFileURL(resolve('dist/index.html')).href;
const portable = pathToFileURL(resolve('output/Ibrahim-Mustafa-Portfolio.html')).href;
const errors = [];
async function open(width, height, mobile = false) {
  const p = await browser.newPage({viewport:{width,height}, isMobile:mobile, hasTouch:mobile, deviceScaleFactor:mobile?2:1});
  p.setDefaultTimeout(15000);
  p.on('pageerror', e=>errors.push(e.message));
  await p.addInitScript(()=>{
    document.addEventListener('animationstart', event=>{
      if (['clasp','issue','separate'].includes(event.animationName))
        document.documentElement.dataset[event.animationName]='played';
    });
  });
  return p;
}
async function settle(p) {
  await p.locator('.work-curtain').waitFor({state:'hidden'});
  assert.equal(await p.evaluate(()=>document.documentElement.dataset.turn),undefined);
}
try {
  for(const mobile of [false,true]){
    const p = mobile ? await open(390,844,true) : await open(1440,900);
    const slug = mobile ? 'reporting' : 'palspace';
    const shot = mobile?'mobile':'desktop';
    let start;
    const paused = new Promise(resolve=>start=resolve);
    await p.route('**/main.js', async route=>{await paused; await route.continue()});
    await p.addInitScript(()=>{
      new MutationObserver((_,obs)=>{
        if(document.documentElement.dataset.turn!=='story')return;
        obs.disconnect();
        window.framesForTest = document.getAnimations();
        for(const a of framesForTest){ a.pause(); a.currentTime=0; }
      }).observe(document,{subtree:true,attributes:true,attributeFilter:['data-turn']});
    });
    await p.goto(new URL('work/'+slug+'.html',site).href,{waitUntil:'commit'});
    await p.locator('.work-curtain').waitFor({state:'visible'});
    assert(await p.evaluate(()=>document.documentElement.dataset.turn==='ready' &&
      document.querySelector('#reader').hidden && !document.documentElement.classList.contains('printing')));
    start();
    await p.waitForLoadState('load');
    await p.evaluate(async()=>{
      await document.fonts.ready;
      await Promise.all([...document.querySelectorAll('.ticket-name img')].map(img=>img.decode()));
    });
    assert.equal(await p.locator('.ticket-stub strong').innerText(),mobile?'03':'02');
    assert(await p.locator('.ticket-name').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    for (const [ms,name] of [[490,'ticket'],[830,'split']]){
      await p.evaluate(t=>framesForTest.forEach(a=>a.currentTime=t),ms);
      await p.screenshot({path:'output/'+shot+'-work-'+name+'.png'});
    }
    await p.evaluate(()=>framesForTest.forEach(a=>a.play()));
    await settle(p);
    await p.close();
    console.log('Direct link, delayed script, ticket and split passed on '+shot);
  }
  for (const url of [site,portable]) {
    const p = await open(1280,800);
    await p.goto(url+'#work');
    await settle(p);
    const visit = async (selector,title) => {
      await p.locator(selector).click();
      await p.locator('#project-title').filter({hasText:title}).waitFor();
      await settle(p);
      assert(await p.evaluate(()=>document.documentElement.dataset.issue==='played' &&
        document.documentElement.dataset.separate==='played' &&
        document.querySelector('#project-title')===document.activeElement &&
        scrollY===0 && document.documentElement.scrollWidth<=innerWidth));
    };
    await visit('.card[data-case="replofy"]','Replofy');
    await visit('.next','Palspace');
    await visit('.read-next','KPI dashboard');
    await visit('.next','Dealer tools');
    await visit('.prev','KPI dashboard');
    await p.locator('.back').click();
    await p.locator('#work-heading').waitFor();
    await settle(p);
    assert(p.url().endsWith('#work'));
    await p.goBack();
    await p.locator('#project-title').filter({hasText:'KPI dashboard'}).waitFor();
    await settle(p);
    await p.goForward();
    await p.locator('#work-heading').waitFor();
    await settle(p);
    await p.close();
    console.log('Four projects, both next links, previous, grid and history passed for '+(url===site?'site':'offline'));
  }
  const p=await open(360,640,true);
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.goto(portable+'#work');
  await p.locator('.card').first().tap();
  await p.locator('#project-title').waitFor();
  await settle(p);
  assert(await p.evaluate(()=>!document.documentElement.dataset.issue && !document.documentElement.dataset.clasp &&
    !document.documentElement.dataset.separate && document.getAnimations().length===0));
  assert.deepEqual(errors,[]);
  console.log('Touch and reduced motion passed.');
}finally{await browser.close()}
