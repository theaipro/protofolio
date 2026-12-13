import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {launch} from './browser.mjs';

const browser = await launch();
const start = process.env.TEST_URL || pathToFileURL(resolve('dist/index.html')).href;
const errors = [];
const chapters = ['home','work','about','journey','lab','contact'];
const browserPage = async (width,height,reduce=false,mobile=false) => {
  const p = await browser.newPage({viewport:{width,height}, reducedMotion:reduce?'reduce':'no-preference',
    hasTouch:mobile, isMobile:mobile, deviceScaleFactor:mobile?2:1});
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(7000);
  return p;
};
const current = async (p,section) => {
  await p.waitForFunction(section => document.querySelector('#menu [aria-current]')?.hash === '#' + section, section);
  assert.equal(await p.locator('.menu-location').textContent(),section[0].toUpperCase()+section.slice(1));
};
const visible = async (p,section) => {
  assert.equal(await p.locator('.prints .show').getAttribute('data-print'),section);
  assert.equal(await p.locator('nav a.preview').evaluate(a=>a.hash),'#'+section);
};
async function checkLayout(p) {
  const layout = await p.evaluate(()=>{
    const box = s => document.querySelector(s).getBoundingClientRect();
    const panel = document.querySelector('.menu-content');
    return {
      size:[innerWidth,innerHeight],
      overflow:[panel.scrollWidth-panel.clientWidth,panel.scrollHeight-panel.clientHeight],
      headerHits:box('.brand').right>box('.menu-button').left || box('.menu-button').right>box('.sound').left || box('.contact-link').right>innerWidth,
      overlaps:box('.prints').top<box('.menu-button').bottom || box('nav a:last-child').bottom>box('.menu-foot').top,
      clipped:[...document.querySelectorAll('nav span')].some(n=>n.getBoundingClientRect().right>box('.menu-content').right+1)
    };
  });
  const msg = JSON.stringify(layout);
  assert(!layout.headerHits && !layout.overlaps && !layout.clipped && layout.overflow.every(x=>x<=1),msg);
}
try{
  const p=await browserPage(1440,900,true);
  await p.goto(start);
  await p.locator('.menu-button').click();
  await p.evaluate(()=>document.fonts.ready);
  for(const [width,height] of [[320,568],[360,640],[375,667],[390,844],[414,896],[430,932],[600,920],[768,1024],[820,1180],[912,1368],[667,375],[844,390],[960,600],[1024,768],[1280,720],[1440,900],[1920,1080],[2560,1440]]) {
    await p.setViewportSize({width,height});
    await p.locator('nav a').last().focus();
    await checkLayout(p);
    assert.equal(await p.evaluate(()=>document.getAnimations().filter(a=>a.playState==='running').length),0);
  }
  await p.close();
  console.log('Menu fits all 18 viewports with reduced motion.');

  for(const mobile of [false,true]){
    const p = await browserPage(...(mobile?[390,844]:[1440,900]),false,mobile);
    const press=s=>mobile?p.locator(s).tap():p.locator(s).click();
    const toggle=()=>press('.menu-button');
    const shot=async id=>p.screenshot({path:'output/'+(mobile?'mobile':'desktop')+'-navigation'+id+'.png'});
    await p.goto(start);
    await p.waitForTimeout(2850);
    await current(p,'home');
    await toggle();
    await p.waitForTimeout(1200);
    await p.evaluate(()=>Promise.all([...document.querySelectorAll('.print-art img')].map(i=>i.decode())));
    await checkLayout(p);
    await visible(p,'home');
    await shot('');
    if(mobile){
      await press('.print-next');
      await visible(p,'work');
      const box=await p.locator('.prints').boundingBox();
      const touch=await p.context().newCDPSession(p);
      for(const [type,x] of [['touchStart',.78],['touchMove',.55],['touchMove',.28],['touchEnd',0]]) {
        await touch.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x:box.x+box.width*x,y:box.y+box.height*.5}]:[]});
      }
      await visible(p,'about');
      assert.equal(await p.locator('.menu-button').getAttribute('aria-expanded'),'true');
      await p.waitForTimeout(510);
      await shot('-about');
      await press('.prints');
      await current(p,'about');
      await p.waitForTimeout(630);
      await toggle();
      await p.waitForTimeout(1050);
      await press('.print-previous');
      await visible(p,'work');
    }
    if(!mobile) {
      for(const id of chapters) {
        await p.locator('nav a[href="#'+id+'"]').hover();
        await visible(p,id);
        if(id==='work' || id==='about') {
          await p.waitForTimeout(560);
          await shot('-'+id);
        }
      }
      await p.keyboard.press('Escape');
      assert(await p.locator('.menu-button').evaluate(b=>b===document.activeElement));
      await p.keyboard.press('Enter');
      await p.keyboard.press('Tab');
      await visible(p,'home');
      await p.keyboard.press('ArrowDown');
      await visible(p,'work');
      await p.keyboard.press('End');
      await visible(p,'contact');
      await p.keyboard.press('Home');
      await visible(p,'home');
    }
    for(const id of ['contact','journey','lab','about','work','home']){
      await press('nav a[href="#'+id+'"]');
      await p.waitForTimeout(750);
      assert.equal(await p.locator('.menu-button').getAttribute('aria-expanded'),'false');
      assert.equal(await p.locator('main').first().evaluate(el=>el.inert),false);
      await current(p,id);
      assert(p.url().endsWith('#'+id));
      await toggle();
      await p.waitForTimeout(960);
      await visible(p,id);
      await checkLayout(p);
      if(id==='contact' && mobile)await shot('-contact');
    }
    await toggle();
    assert.equal(await p.locator('.menu-button').getAttribute('aria-expanded'),'false');
    await p.locator('#menu').waitFor({state:'hidden',timeout:2500});
    assert.equal(await p.evaluate(()=>scrollY),0);
    await p.close();
    console.log('Navigation, previews, section jumps and return passed on '+(mobile?'mobile':'desktop'));
  }

  for(const url of [start,pathToFileURL(resolve('output/Ibrahim-Mustafa-Portfolio.html')).href]){
    const p=await browserPage(1280,800,true);
    await p.goto(url+'#work');
    await p.locator('.card').nth(2).click();
    await p.locator('#project-title').waitFor();
    await p.locator('.menu-button').click();
    await visible(p,'work');
    await p.locator('#menu a[href$="#journey"]').click();
    await current(p,'journey');
    await p.goBack();
    await p.locator('#project-title').waitFor();
    assert(!await p.locator('#menu').isVisible());
    await current(p,'work');
    await p.close();
  }
  assert.deepEqual(errors,[]);
  console.log('Project pages, offline copy and browser history passed.');
}finally{await browser.close()}
