import {launch} from './browser.mjs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const b=await launch();
try{
  for(const [width,height] of [[1280,800],[390,844]]){
    const p=await b.newPage({viewport:{width,height}});
    let resume;
    const paused=new Promise(ok=>resume=ok);
    await p.route('**/main.js',async route=>{await paused;await route.continue()});
    await p.goto(process.env.TEST_URL || pathToFileURL('dist/index.html').href,{waitUntil:'commit'});
    await p.waitForSelector('.cover-print',{state:'attached'});
    const initial=await p.evaluate(()=>{
      window.animations=document.getAnimations();
      for(const a of animations){a.pause();a.currentTime=250;}
      return [document.documentElement.className,getComputedStyle(document.querySelector('.cover-print')).visibility,typeof window.printCover];
    });
    assert.deepEqual(initial,['printing','visible','undefined']);
    await p.screenshot({path:'output/opening-'+width+'.png'});
    for(const n of [1030,1570,2850]){
      await p.evaluate(t=>animations.forEach(a=>a.currentTime=t),n);
      if(width===1280)await p.screenshot({path:'output/opening-frame-'+n+'.png'});
    }
    assert.equal(await p.locator('.cover-print').evaluate(el=>getComputedStyle(el).visibility),'hidden');
    resume();
    await p.waitForLoadState('load');
    assert.equal(await p.locator('.cover-print').evaluate(el=>getComputedStyle(el).visibility),'hidden');
    await p.locator('.replay').click();
    assert(await p.locator('.cover-print').isVisible());
    const pen=await p.evaluate(()=>document.getAnimations().find(a=>a.animationName==='pen')?.effect.getComputedTiming().endTime);
    assert.equal(pen,2700);
    await p.close(); console.log('Delayed main script and 2700ms replay passed at '+width);
  }
} finally { await b.close() }
