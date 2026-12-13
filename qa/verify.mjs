import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {launch,local} from './browser.mjs';

const browser = await launch();
await mkdir('./output', {recursive:true});
const errors = [];
const start = process.env.TEST_URL || local;

async function open(width,height,scale=1,motion='no-preference') {
  const page = await browser.newPage({
    viewport:{width,height}, deviceScaleFactor:scale, reducedMotion:motion,
    hasTouch:width < 760, isMobile:width < 760
  });
  page.on('pageerror', err => errors.push(err.message));
  page.on('requestfailed', req => {
    // Chromium hands the PDF navigation to its download manager. Verify its contents below.
    if (!req.url().endsWith('/Ibrahim-Mustafa-CV.pdf')) errors.push(req.url());
  });
  page.on('console', m => { if(m.type()==='error') errors.push(m.text()); });
  await page.goto(start);
  await page.evaluate(()=>document.fonts.ready);
  return page;
}
async function capture(p,name) {
  await p.screenshot({path:'output/' + name + '.png'});
}
async function jump(p,id) {
  await p.evaluate(id=>document.querySelector('#'+id).scrollIntoView({behavior:'instant'}),id);
  await p.waitForTimeout(1280);
}
async function smoke(width,height) {
  const p = await open(width,height,1,'reduce');
  await p.waitForTimeout(100);
  const data = await p.evaluate(()=>{
    const rect=s=>document.querySelector(s).getBoundingClientRect();
    return {
      overflow: document.documentElement.scrollWidth - innerWidth,
      titleInView:rect('h1').left >= 0 && rect('h1').right <= innerWidth && rect('h1').top > rect('.site-header').bottom,
      buttonsAboveTime:rect('.actions').bottom < rect('.hero-base').top,
      noMotion:document.getAnimations().filter(a=>a.playState==='running').length===0,
      headingClash: rect('h1').right - rect('.scene').left
    };
  });
  assert.equal(data.overflow,0,'Overflow at '+width);
  assert(data.titleInView && data.buttonsAboveTime && data.noMotion, width+'px '+JSON.stringify(data));
  await p.locator('.card').nth(3).click();
  await p.locator('#project-title').waitFor();
  assert((await p.locator('#project-title').innerText()).toLowerCase().includes('dealer tools'));
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Reader overflow at '+width);
  await p.locator('.back').click();
  await p.locator('#work-heading').waitFor();
  console.log('OK reduced motion, layout and case study at',width,height);
  await p.close();
}

try {
  for (const [w,h] of [[320,568],[375,667],[414,896],[600,920],[768,1024],[820,1180],[960,600],[1024,768],[1280,720],[1536,864],[1920,1080],[2560,1440]]) {
    await smoke(w,h);
  }
  for (const mobile of [false,true]) {
    const p=mobile ? await open(390,844,2) : await open(1440,900,1.5);
    const name=mobile?'mobile':'desktop';
    const click=s=>mobile?p.locator(s).tap():p.locator(s).click();
    await p.waitForTimeout(3050);
    assert(await p.locator('.cover-print').evaluate(el=>getComputedStyle(el).visibility==='hidden'));
    if(mobile) await p.screenshot({path:'output/mobile-cover.png',clip:{x:0,y:0,width:390,height:await p.locator('.hero').evaluate(el=>el.offsetHeight)}, fullPage:true});
    assert(await p.locator('h1').isVisible());
    assert.equal(await p.locator('.lab-list a').count(),4);
    assert(await p.evaluate(()=>[...document.querySelectorAll('a[href^="#"]')].every(a=>a.hash.startsWith('#work/')||!!document.getElementById(a.hash.slice(1)))));
    assert(await p.evaluate(()=>document.fonts.check('100px DM') && document.fonts.check('italic 64px Fraunces')));
    assert(await p.locator('time').textContent().then(t=>/^\d\d:\d\d:\d\d$/.test(t)));
    await capture(p,name);
    await click('.scene');
    await p.waitForTimeout(1600);
    assert.equal(await p.locator('.scene').getAttribute('aria-pressed'),'true');
    if(!mobile) await capture(p,'falcon');
    await click('.scene');
    await click('.sound');
    assert.equal(await p.locator('.sound-state').textContent(),'on');
    await p.waitForFunction(()=>audio.state==='running');
    await click('.sound');
    assert.equal(await p.locator('.sound-state').textContent(),'off');
    await p.waitForFunction(()=>audio.state==='suspended');
    const [cv] = await Promise.all([p.waitForEvent('download'),click('.actions a[download]')]);
    assert.equal(cv.suggestedFilename(),'Ibrahim-Mustafa-CV.pdf');
    assert.equal(await cv.failure(),null);
    assert((await readFile(await cv.path())).equals(await readFile('assets/Ibrahim-Mustafa-CV.pdf')));
    if(mobile){
      await click('.menu-button');
      await click('nav a[href="#work"]');
      assert.equal(await p.locator('.menu-button').getAttribute('aria-expanded'),'false');
    } else {
      await click('.primary');
    }
    await p.waitForTimeout(2050);
    assert(p.url().endsWith('#work'));
    assert.equal(await p.locator('nav [aria-current]').getAttribute('href'),'#work');
    await capture(p,name+'-work');
    await jump(p,'showcase');
    await capture(p,name+'-showcase');
    await click('#showcase .filters [data-album="palspace"]');
    await p.waitForTimeout(650);
    await capture(p,name+'-palspace');
    await click('#showcase .photo-mount');
    await click('.magnify');
    assert(await p.locator('.viewer.zoomed').isVisible());
    await click('.magnify');
    await p.keyboard.press('ArrowRight');
    assert((await p.locator('.viewer-base').innerText()).includes('Inside'));
    await p.keyboard.press('Escape');
    await click('#showcase .filters [data-album="mobile"]');
    await p.waitForTimeout(600);
    await capture(p,name+'-executive-mobile');
    await click('.card[data-case="replofy"]');
    await p.locator('#project-title').waitFor();
    await p.evaluate(() => Promise.allSettled(document.querySelector('#reader').getAnimations({subtree:true}).map(a=>a.finished)));
    await capture(p,name+'-case');
    for (const title of ['Replofy','Palspace','KPI dashboard','Dealer tools']) {
      await p.locator('#project-title').filter({hasText:title}).waitFor();
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await click('#reader .primary');
      await p.waitForTimeout(1000);
      if (title === 'Replofy') await capture(p,name+'-demo');
      if (title === 'KPI dashboard') assert((await p.locator('.build-notes').innerText()).includes('8,007'));
      for (let i=0; i<3; i++) {
        await click('.example-step');
        const label = await p.locator('.sample .micro').textContent();
        assert(label.startsWith('0' + ((i+1)%3+1)));
      }
      if (title !== 'Dealer tools') await click('.next');
    }
    await click('.prev');
    await p.locator('#project-title').filter({hasText:'KPI dashboard'}).waitFor();
    await click('.back');
    await p.locator('#work-heading').waitFor();
    await jump(p,'about');
    await click('.snapshot');
    assert(await p.locator('.headshot').isVisible());
    await click('.snapshot');
    assert(await p.locator('.sketch').isVisible());
    await click('.toolkit summary');
    assert(await p.locator('.toolkit').evaluate(el=>el.open));
    await click('.toolkit summary');
    await jump(p,'about');
    await capture(p,name+'-about');
    await jump(p,'journey');
    await capture(p,name+'-journey');
    for (let i=0; i<5; i++) {
      await click('.later');
      assert.equal(await p.locator('.stops [aria-selected=true]').getAttribute('id'),'stop'+((i+1)%5));
    }
    await p.locator('#stop0').focus();
    await p.keyboard.press('End');
    assert((await p.locator('.note-copy').textContent()).includes('Replofy'));
    await jump(p,'after-hours');
    await capture(p,name+'-chess');
    await click('.hint');
    assert.equal(await p.locator('.hinted').getAttribute('data-square'),'a8');
    await click('[data-square=b1]');
    assert((await p.locator('.feedback').textContent()).includes('safe'));
    await click('[data-square=a8]');
    assert((await p.locator('.feedback').textContent()).includes('Checkmate'));
    await click('.hint');
    assert(await p.locator('[data-square=a1] svg').isVisible());
    await jump(p,'lab');
    await click('.more-work summary');
    assert(await p.locator('.lab-list a').first().isVisible());
    await p.locator('.more-work').evaluate(el=>el.scrollIntoView({behavior:'instant'}));
    await capture(p,name+'-lab');
    await click('.more-work summary');
    await click('.contact-link');
    await p.waitForTimeout(1850);
    assert(p.url().endsWith('#contact'));
    await p.evaluate(()=>scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}));
    await p.waitForTimeout(500);
    await capture(p,name+'-cairo');
    assert(await p.locator('.city img').evaluate(img=>img.naturalWidth>2000));
    await click('.credits a');
    await p.waitForFunction(()=>scrollY===0,null,{timeout:9000});
    assert.equal(await p.evaluate(()=>scrollY),0);
    console.log('OK',name,'controls, navigation, projects, demos, timeline, puzzle, CV, audio, links, home return');
    await p.close();
  }
  assert.deepEqual(errors,[]);
  console.log('All checks passed.');
} finally {await browser.close();}
