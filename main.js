'use strict';

const $ = (selector, root = document) => root.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

// Replay the two-colour print after it has settled, with no loading gate.
function printCover() {
  if (reduced.matches) return;
  const cover = document.documentElement;
  cover.classList.remove('printing');
  void cover.offsetWidth;
  cover.classList.add('printing');
}
$('.replay').addEventListener('click',() => {
  scrollTo({top:0,behavior:'instant'});
  printCover();
});

const snapshot = $('.snapshot');
snapshot.addEventListener('click', () => {
  snapshot.setAttribute('aria-pressed', snapshot.getAttribute('aria-pressed') !== 'true');
  playNote(392);
});

function buildExample(current) {
  const demo = $('.example');
  const total = current.steps.length;
  demo.innerHTML = '<div class="micro">Interactive example &nbsp; / &nbsp; Sample data</div><div class="progress" aria-hidden="true">' + '<i></i>'.repeat(total) + '</div><div class="sample" aria-live="polite"></div><button class="example-step" type="button"></button>';
  let step = 0;
  const next = $('.example-step',demo);
  const sample = $('.sample',demo);
  function render() {
    const [heading, body, label] = current.steps[step];
    demo.querySelectorAll('.progress i').forEach((line,i)=>line.classList.toggle('filled',i<=step));
    sample.innerHTML = '<span class="micro">' + twoDigits(step + 1) + ' / ' + twoDigits(total) + '</span><h3>' + heading + '</h3><p>' + body + '</p>';
    next.innerHTML = label + '<svg class="icon"><use href="#' + (step === total - 1?'flip':'arrow') + '"/></svg>';
    if (!reduced.matches) sample.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:285});
  }
  next.addEventListener('click', () => {
    step = (step + 1) % total;
    render();
    playNote([220,329.63,392][step % 3]);
  });
  render();
}

// Navigation and time
const header = $('.site-header');
const menuButton = $('.menu-button');
const menu = $('#menu');
const menuLinks = all('#menu nav a');
const locations = menuLinks.map(a => $(a.hash));
const menuPrints = menuLinks.map(a => $('[data-print="' + a.hash.slice(1) + '"]'));
const readingArea = all('.skip, main, footer');
const hero = $('.hero');
const scene = $('.scene');
const city = $('.city');

const clock = $('.clock');
const timeFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit', second: '2-digit'
});
function showTime() {
  const now = new Date();
  clock.dateTime = now.toISOString();
  clock.textContent = timeFormat.format(now);
}
showTime();
setInterval(showTime, 1000);

// Reuse the original art, including the embedded assets in the offline edition.
function preparePrints() {
  function addArt(section, image) {
    const img = new Image();
    img.alt = '';
    img.src = image.src;
    $('[data-print="' + section + '"] .print-art').append(img);
  }
  addArt('home', $('.portrait img'));
  const kit = $('#photos').content.querySelector('.pals');
  addArt('work', $('img:last-child',kit));
  addArt('work', $('img:first-child',kit));
  addArt('about', $('.sketch'));
  addArt('contact', $('.city img'));
  $('[data-print="lab"] svg').innerHTML = pieces.rook;
}
let activeSection = -1;
const printLink = $('.prints');
let previewIndex = 0;
function previewSection(index) {
  previewIndex = index;
  printLink.href = menuLinks[index].getAttribute('href');
  printLink.setAttribute('aria-label','Go to ' + menuLinks[index].textContent);
  menuLinks.forEach((link, i) => {
    link.classList.toggle('preview', i === index);
    menuPrints[i].classList.toggle('show', i === index);
    menuPrints[i].setAttribute('aria-hidden', i !== index);
  });
}
function turnPrint(direction) {
  previewSection((previewIndex + direction + menuLinks.length) % menuLinks.length);
}
$('.print-previous').addEventListener('click', () => turnPrint(-1));
$('.print-next').addEventListener('click', () => turnPrint(1));
let swipeStart;
printLink.addEventListener('touchstart', e => {
  swipeStart = e.touches.length === 1 ? e.touches[0] : null;
}, {passive:true});
printLink.addEventListener('touchend', e => {
  if (!swipeStart) return;
  const x = e.changedTouches[0].clientX - swipeStart.clientX;
  const y = e.changedTouches[0].clientY - swipeStart.clientY;
  swipeStart = null;
  if (Math.abs(x) > Math.max(28, Math.abs(y))) {
    e.preventDefault();
    turnPrint(x < 0 ? 1 : -1);
  }
}, {passive:false});
function setMenu(open) {
  if (open === !menu.inert) return;
  if (open) {
    if (!$('.print-art img')) preparePrints();
    previewSection(activeSection);
    $('.menu-content').scrollTop = 0;
    playNote(293.66);
  }
  header.classList.toggle('menu-open', open);
  menuButton.setAttribute('aria-expanded', open);
  menuButton.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
  menu.inert = !open;
  readingArea.forEach(el => el.inert = open);
  menuButton.focus({preventScroll:true});
}
menuLinks.forEach((link,i) => {
  link.style.setProperty('--order',i);
  link.addEventListener('pointerenter', e => {
    if (e.pointerType === 'mouse') previewSection(i);
  });
  link.addEventListener('focus', () => previewSection(i));
});
menuButton.addEventListener('click', () => setMenu(menu.inert));
header.addEventListener('click', e => {
  const link = e.target.closest('a');
  if (menu.inert || !link?.hash || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  // Land behind the departing sheet without scrolling through intervening chapters.
  document.documentElement.style.scrollBehavior = 'auto';
  setMenu(false);
  requestAnimationFrame(() => document.documentElement.style.removeProperty('scroll-behavior'));
});
document.addEventListener('keydown', e => {
  if (menu.inert) return;
  if (e.key === 'Escape') return setMenu(false);
  if (e.altKey || e.metaKey || e.ctrlKey) return;
  const i = menuLinks.indexOf(document.activeElement);
  const last = menuLinks.length - 1;
  const next = {ArrowUp:i <= 0 ? last : i-1, ArrowDown:i === last ? 0 : i+1, Home:0, End:last}[e.key];
  if (next !== undefined) {
    e.preventDefault();
    menuLinks[next].focus({preventScroll:true});
    menuLinks[next].scrollIntoView({block:'nearest',behavior:'instant'});
  }
});
window.addEventListener('hashchange', () => setMenu(false));
window.addEventListener('pagehide', () => setMenu(false));

function updatePage() {
  const height = window.innerHeight;
  header.classList.toggle('scrolled', window.scrollY > 30);
  header.style.setProperty('--progress', clamp(scrollY / Math.max(1, document.documentElement.scrollHeight-height),0,1));
  const atEnd = scrollY + height >= document.documentElement.scrollHeight - 2;
  const index = atEnd || locations.at(-1).getBoundingClientRect().top < height * .4 ? locations.length-1 :
    document.body.classList.contains('story-open') ? 1 :
    Math.max(0,locations.findLastIndex(el => el.getBoundingClientRect().top < height * .4));
  if (index !== activeSection) {
    activeSection = index;
    $('.menu-location').textContent = menuLinks[index].textContent;
    menuButton.setAttribute('aria-description', 'Current section: ' + menuLinks[index].textContent);
    menuLinks.forEach((link, i) => {
      if (i === index) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  if (reduced.matches) return;
  if (scrollY < height * 1.5) scene.style.setProperty('--scroll', (scrollY * .09) + 'px');
  const bounds = city.getBoundingClientRect();
  if (bounds.top < height) {
    const progress = clamp((height - bounds.top) / (bounds.height + 60), 0, 1);
    city.style.setProperty('--sun-y', (1 - progress) * 56 + '%');
  }
}
let scheduled = false;
function queueUpdate() {
  if (!scheduled) {
    scheduled = true;
    requestAnimationFrame(() => { scheduled = false; updatePage(); });
  }
}
window.addEventListener('scroll', queueUpdate, {passive:true});
window.addEventListener('resize', queueUpdate);
new ResizeObserver(queueUpdate).observe(document.body);
document.fonts.ready.then(updatePage);
updatePage();

const entrance = new IntersectionObserver(entries => {
  for (const entry of entries) if (entry.isIntersecting) {
    entry.target.classList.remove('pending');
    entrance.unobserve(entry.target);
  }
}, {rootMargin:'0px 0px -4% 0px'});
for (const el of all('.reveal')) {
  if (el.getBoundingClientRect().top >= innerHeight && !reduced.matches) {
    el.classList.add('pending');
    entrance.observe(el);
  }
}

// A soft, opt-in soundscape, synthesized locally.
const sound = $('.sound');
let audio, master;
let soundOn = false;
function tone(frequency, start, attack, length, volume) {
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.frequency.value = frequency;
  gain.gain.setValueAtTime(.00001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + attack);
  gain.gain.exponentialRampToValueAtTime(.00001, start + length);
  osc.connect(gain).connect(master);
  osc.start(start);
  osc.stop(start + length + .05);
  osc.onended = () => {osc.disconnect(); gain.disconnect();};
}
function playNote(note) {
  if (!soundOn) return;
  const t = audio.currentTime;
  tone(note, t, .035, 2.8, .15);
  tone(note * 2.004, t + .09, .03, 1.8, .046);
  tone(note * 1.5, t + .26, .09, 2, .07);
}
function startAudio() {
  audio = new AudioContext();
  master = audio.createGain();
  master.gain.value = 0;
  master.connect(audio.destination);
  let bar = 0;
  function score() {
    const roots = [110, 82.41, 73.42, 98];
    const base = roots[bar++ % roots.length];
    [1, 1.5, 2.002, 3].forEach((ratio, index) => {
      tone(base * ratio, audio.currentTime + index * .14, 1.8, 13, .1 / (1 + index * .6));
    });
  }
  score();
  setInterval(() => {
    if (audio.state === 'running') score();
  }, 5800);
}
let muteTimer;
sound.addEventListener('click', async () => {
  clearTimeout(muteTimer);
  if (!audio) startAudio();
  soundOn = !soundOn;
  sound.setAttribute('aria-pressed', soundOn);
  $('.sound-state').textContent = soundOn ? 'on' : 'off';
  if (soundOn) await audio.resume();
  master.gain.setTargetAtTime(soundOn ? .33 : 0, audio.currentTime, .075);
  if (soundOn) playNote(329.63);
  else muteTimer = setTimeout(() => audio.suspend(), 490);
});
document.addEventListener('visibilitychange', () => {
  if (!soundOn) return;
  if (document.hidden) audio.suspend();
  else audio.resume();
});

// Keep animations local to the visible scene and cap pixel density on mobile.
function animateCanvas(canvas, draw) {
  const ctx = canvas.getContext('2d');
  let width, height, frame, last, time = 0, visible = false;
  function size() {
    const ratio = Math.min(2, devicePixelRatio);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    render(0);
  }
  function render(dt) {
    ctx.clearRect(0, 0, width, height);
    if (width && height) draw(ctx, width, height, time, dt);
  }
  function tick(now) {
    const dt = Math.min((now - last) / 1000, .06);
    if (dt > .016) {
      time += dt;
      render(dt);
      last = now;
    }
    frame = requestAnimationFrame(tick);
  }
  function schedule() {
    cancelAnimationFrame(frame);
    if (!visible || document.hidden || reduced.matches) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  new ResizeObserver(size).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }).observe(canvas);
  document.addEventListener('visibilitychange', schedule);
  reduced.addEventListener('change', () => {size(); schedule();});
}

// Pivot the two printed covers around a shared edge.
scene.addEventListener('click', () => {
  const flipped = scene.getAttribute('aria-pressed') !== 'true';
  scene.setAttribute('aria-pressed', flipped);
  playNote(flipped ? 164.81 : 329.63);
});
hero.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || reduced.matches) return;
  const r = hero.getBoundingClientRect();
  scene.style.setProperty('--mx', (e.clientX/r.width - .5) * 26 + 'px');
  scene.style.setProperty('--my', ((e.clientY-r.top)/r.height - .5)*18 + 'px');
});
hero.addEventListener('pointerleave', () => {
  scene.style.setProperty('--mx','0px');
  scene.style.setProperty('--my','0px');
});

// The flock spreads around the pointer and settles back into flight.
let mouse = null, sunShift = 0;
function pointAtSky(e) {
  const r = city.getBoundingClientRect();
  mouse = {x:e.clientX - r.left, y:e.clientY - r.top};
}
city.addEventListener('pointermove', pointAtSky);
city.addEventListener('pointerdown', pointAtSky);
city.addEventListener('pointerleave', () => {mouse = null;});
const birds = Array.from({length:26}, (_,i) => ({
  x:(i / 26 + .08 * Math.random()) % 1,
  y:.095 + Math.random()*.24,
  z:.6 + Math.random()*.91,
  phase:Math.random()*7, shiftX:0, shiftY:0
}));
function wing(ctx,x,y,size,phase,color) {
  const flap = Math.sin(phase) * .56;
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(size,size);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0,.19);
  ctx.quadraticCurveTo(-.41,flap,-1,flap-.08);
  ctx.quadraticCurveTo(-.55,flap-.27,0,-.03);
  ctx.quadraticCurveTo(.55,flap-.27,1,flap-.08);
  ctx.quadraticCurveTo(.42,flap,0,.19);
  ctx.fill();
  ctx.restore();
}
animateCanvas($('.birds'), (ctx,w,h,t,dt) => {
  const shift = mouse && !reduced.matches ? (mouse.x/w - .5) * w*.042 : 0;
  if (Math.abs(sunShift - shift) > .08) {
    sunShift += (shift - sunShift)*(1 - Math.exp(-dt*3));
    city.style.setProperty('--sun-x', sunShift + 'px');
  }
  for (const b of birds) {
    const x = ((b.x + t*.018*b.z) % 1.06 - .03)*w;
    const y = (b.y + .07*Math.sin(b.phase + t*.53) + .025*Math.sin(t*1.8 + b.x*56))*h;
    const vx = mouse ? x - mouse.x : w;
    const vy = mouse ? y - mouse.y : h;
    const dist = Math.max(.5, Math.hypot(vx,vy));
    const force = Math.max(0, Math.min(w*.16,180)-dist);
    const ease = 1 - Math.exp(-dt*4);
    b.shiftX += (force * vx/dist - b.shiftX)*ease;
    b.shiftY += (force * vy/dist - b.shiftY)*ease;
    const bx = x + b.shiftX, by = y + b.shiftY;
    const overSun = Math.hypot(bx - w*.355 - sunShift,by - h*.425) < w*.113;
    ctx.globalAlpha = overSun ? .95 : .53*b.z;
    wing(ctx,bx,by,Math.max(4,w*.0048)*b.z,t*4.45+b.phase,overSun?'#111e39':'#fff8e9');
  }
  ctx.globalAlpha = 1;
});

// The hosted edition has individual project URLs. In the portable file the
// same reader uses fragment links, which also preserve back and forward.
const reader = $('#reader');
const portfolio = $('#portfolio');
const originalTitle = document.title;
const cards = all('.card');
const slugs = cards.map(card => card.dataset.case);
const projects = slugs.map(slug => projectCatalog[slug]);
const twoDigits = value => String(value).padStart(2, '0');
const hostedStory = document.body.dataset.project;
const arrow = '<svg class="icon" aria-hidden="true"><use href="#arrow"/></svg>';
// Snapshots stay in the original product colours, inside a paper mount.
const photos = [...$('#photos').content.children];
const viewer = $('.viewer');
let viewing;
const zoom = $('.magnify');
function setZoom(active) {
  viewer.classList.toggle('zoomed', active);
  zoom.setAttribute('aria-pressed', active);
  zoom.textContent = active ? 'Fit to screen' : 'Zoom in';
  $('.magnified').scrollTo(0,0);
}
function controls(el, advance) {
  el.innerHTML = '<button aria-label="Previous image">'+arrow+'</button><span class="micro"></span><button aria-label="Next image">'+arrow+'</button>';
  el.firstElementChild.onclick=()=>advance(-1);
  el.lastElementChild.onclick=()=>advance(1);
}
function showViewer() {
  const {item,count} = viewing.read();
  setZoom(false);
  $('.viewer-head b').textContent=item.dataset.title;
  $('.viewer-base>span').textContent=item.dataset.caption;
  $('.viewer .gallery-controls span').textContent=count;
  $('.viewer .slide-image').replaceChildren(item.cloneNode(true));
}
function moveViewer(by) {
  viewing.advance(by);
  showViewer();
}
controls($('.viewer .gallery-controls'),moveViewer);
zoom.onclick=()=>setZoom(!viewer.classList.contains('zoomed'));
$('.dismiss').onclick=()=>viewer.close();
viewer.addEventListener('keydown',e=>{
  if (viewer.classList.contains('zoomed')) return;
  if (e.key==='ArrowLeft') moveViewer(-1);
  if (e.key==='ArrowRight') moveViewer(1);
});
viewer.addEventListener('click',e=>{if(e.target===viewer)viewer.close()});
viewer.addEventListener('close',()=>{viewing=null;setZoom(false)});
function enableSwipe(el,change){
  let touch;
  el.addEventListener('touchstart',e=>{touch=e.touches.length===1?e.touches[0]:null},{passive:true});
  el.addEventListener('touchend',e=>{
    if(!touch||viewer.classList.contains('zoomed'))return;
    const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY;
    touch=null;
    if(Math.abs(dx)>50 && Math.abs(dx)>Math.abs(dy)*1.6)change(dx<0?1:-1);
  },{passive:true});
}
enableSwipe($('.magnified'),moveViewer);
function mountGallery(root, list = photos) {
  let selected = 0;
  if(!list.length)return;
  const mount=$('.photo-mount',root);
  const image=$('.slide-image',root);
  const read=()=>({item:list[selected],count:twoDigits(selected+1)+' / '+twoDigits(list.length)});
  function select(index,animate=true) {
    selected=(index+list.length)%list.length;
    const {item,count}=read();
    const {caption,text,album,title}=item.dataset;
    root.querySelectorAll('.filters button').forEach(btn=>btn.setAttribute('aria-pressed',btn.dataset.album===album));
    $('.gallery-text',root).innerHTML='<h3>'+caption+'</h3><p>'+text+'</p>';
    $('.photo-caption span',root).textContent=title;
    $('.gallery-controls span',root).textContent=count;
    mount.setAttribute('aria-label','Enlarge '+title+' — '+caption);
    const frame=item.cloneNode(true);
    for (const img of frame.querySelectorAll('img')) img.loading=animate?'eager':'lazy';
    image.replaceChildren(frame);
    if(animate&&!reduced.matches) image.animate([{opacity:.24,transform:'translateX(16px)'},{opacity:1,transform:'none'}],{duration:400,easing:'ease-out'});
  }
  const advance=by=>select(selected+by);
  controls($('.gallery-controls',root),advance);
  enableSwipe(mount,advance);
  root.querySelectorAll('.filters button').forEach(btn=>btn.onclick=()=>select(list.findIndex(i=>i.dataset.album===btn.dataset.album)));
  mount.onclick=()=>{
    viewing={read,advance};
    showViewer();
    viewer.showModal();
    $('.dismiss').focus();
  };
  select(0,false);
}
if (!hostedStory) mountGallery($('#showcase'));

const caseLink = index => hostedStory ? './' + slugs[index] + '.html' : '#work/' + slugs[index];
const homeLink = id => (hostedStory ? '../index.html' : '') + '#' + id;
let currentCase = -1;

// Close the paper over the current view before following the real link. The
// same sequence works with HTML pages, local files and portable hash routes.
const pageState = document.documentElement.dataset;
const curtain = $('.work-curtain');
function resetTurn() {
  delete pageState.turn;
}
function animateTurn(state, onFinish) {
  pageState.turn = state;
  const pending = curtain.getAnimations({subtree:true}).map(a => a.finished);
  // A route change or a switch to reduced motion can cancel these animations.
  Promise.allSettled(pending).then(() => {
    if (pageState.turn === state) onFinish();
  });
}
document.addEventListener('click', e => {
  const link = e.target.closest('.card, .reader-bar a, .read-next');
  if (!link || reduced.matches || e.defaultPrevented || e.button !== 0 ||
      e.metaKey || e.shiftKey || e.ctrlKey || e.altKey || link.target) return;
  e.preventDefault();
  if (pageState.turn !== 'closing') animateTurn('closing', () => location.assign(link.href));
});
function revealWork(index) {
  if (reduced.matches) return resetTurn();
  if (index >= 0) {
    const project = projects[index];
    $('.ticket-top span').textContent = project.type;
    $('.ticket-stub strong').textContent = twoDigits(index + 1);
    const label = $('.ticket-name');
    const logo = slugs[index] === 'replofy' ? $('.replofy-wordmark') : slugs[index] === 'palspace' ? $('.pals img', $('#photos').content) : null;
    if (logo) {
      const brand = logo.cloneNode();
      brand.alt = project.title;
      label.replaceChildren(brand);
    } else {
      label.textContent = project.title;
      const dot = document.createElement('i');
      dot.textContent = '.';
      label.append(dot);
    }
  }
  animateTurn(index >= 0 ? 'story' : 'grid', resetTurn);
}
// History may restore the outgoing page from the back/forward cache.
window.addEventListener('pageshow', e => { if (e.persisted) resetTurn(); });

function renderRoute() {
  const index = slugs.indexOf(hostedStory || location.hash.match(/^#work\/([a-z-]+)$/)?.[1]);
  if (currentCase === index) {
    if (pageState.turn === 'ready') revealWork(index);
    return;
  }
  if (viewer.open) viewer.close();
  document.documentElement.classList.remove('printing');
  const leaving = currentCase;
  currentCase = index;
  portfolio.hidden = index >= 0;
  reader.hidden = index < 0;
  document.body.classList.toggle('story-open',index>=0);
  if (index < 0) {
    document.title = originalTitle;
    reader.replaceChildren();
    const anchor = document.getElementById(location.hash.slice(1)) || hero;
    anchor.scrollIntoView({behavior:'instant'});
    if (anchor.id === 'work' && leaving >= 0) {
      cards[leaving].focus({preventScroll:true});
      if (cards[leaving].getBoundingClientRect().top > innerHeight - 100)
        cards[leaving].scrollIntoView({behavior:'instant',block:'center'});
    }
    updatePage();
    if (anchor.id === 'work') revealWork(index);
    else resetTurn();
    return;
  }
  const project = projects[index];
  const next = (index + 1) % cards.length;
  const prev = (index + cards.length - 1) % cards.length;
  const {role, headline, intro, proof, detail} = project;
  document.title = project.title + ' — Ibrahim Mustafa';
  const spotlight = cards[index].querySelector('.mini').outerHTML;
  const link = project.url
    ? '<a class="text-link" href="'+project.url+'" target="_blank" rel="noopener">Visit '+project.title+' <svg class="icon"><use href="#external"/></svg></a>'
    : '';
  reader.innerHTML = `
    <div class="wrap">
      <div class="reader-bar"><a href="${homeLink('work')}" class="text-link back">${arrow} All projects</a>
        <div><span class="micro">${twoDigits(index + 1)} &nbsp; / &nbsp; ${twoDigits(cards.length)}</span>
          <a href="${caseLink(prev)}" class="prev" aria-label="Previous project">${arrow}</a>
          <a href="${caseLink(next)}" class="next" aria-label="Next project">${arrow}</a>
        </div>
      </div>
      <div class="reader-hero">
        <div>
          <div class="micro">${project.type} &nbsp; / &nbsp; ${role}</div>
          <h1 id="project-title" tabindex="-1">${project.title}<i>.</i></h1>
          <p>${headline}</p>
          <div class="actions"><a class="pill primary" href="#demo">Try the example <svg class="icon down"><use href="#arrow"/></svg></a>${link}</div>
        </div>
        ${spotlight}
      </div>
    </div>
    <section id="demo"><div class="wrap studio">
      <div class="studio-copy">
        <div class="micro">01 &nbsp; / &nbsp; The problem</div>
        <h2>${project.example.title}<i>.</i></h2>
        <p>${intro}</p>
      </div>
      <div class="example"></div>
    </div></section>
    <section class="wrap build-notes">
      <div><div class="micro">02 &nbsp; / &nbsp; My contribution</div><h2>What I <em>built.</em></h2>
        <div class="tech">${project.tools.map(name=>'<span>'+name+'</span>').join('')}</div>
      </div>
      <div class="engineering"><p>${project.contribution}</p>
        <h3>${proof}</h3><p>${detail}</p>
      </div>
    </section>
    <a class="wrap read-next" href="${caseLink(next)}"><span><span class="micro">Next project</span><strong>${projects[next].title}</strong></span>${arrow}</a>`;
  const album = photos.filter(photo => project.albums.includes(photo.dataset.album));
  if (album.length) {
    const gallery = $('#showcase').cloneNode(true);
    gallery.removeAttribute('id');
    gallery.className='showcase case-showcase';
    gallery.setAttribute('aria-labelledby','screen-heading');
    $('h2',gallery).id='screen-heading';
    const filters = $('.filters', gallery);
    if (project.albums.length === 1) filters.remove();
    else for (const button of filters.querySelectorAll('button')) {
      if (!project.albums.includes(button.dataset.album)) button.remove();
      else if (button.dataset.label) button.textContent = button.dataset.label;
    }
    $('.build-notes',reader).before(gallery);
    mountGallery(gallery, album);
  }
  buildExample(project.example);
  if(!hostedStory){
    $('#demo',reader).id = 'example-demo';
    $('.primary',reader).addEventListener('click',e=>{
      e.preventDefault();
      $('.studio',reader).parentElement.scrollIntoView({behavior:reduced.matches?'instant':'smooth'});
    });
  }
  const target = hostedStory && document.getElementById(location.hash.slice(1));
  if (target && (reader.contains(target) || target.id === 'contact')) {
    target.scrollIntoView({behavior:'instant'});
  } else {
    window.scrollTo({top:0,behavior:'instant'});
    $('#project-title').focus({preventScroll:true});
  }
  updatePage();
  revealWork(index);
  playNote([220,277.18,329.63,415.3][index % 4]);
}
if (hostedStory) {
  for(const a of all('.site-header a, .skip, .credits a')) {
    if (a.hash && a.hash !== '#contact') a.setAttribute('href','../index.html' + a.hash);
  }
}
window.addEventListener('hashchange',renderRoute);
renderRoute();

// A set of dated notebook leaves. Only the current spread is in the tab order.
const milestones = [
  ['Choosing a first bike', 'I wrote a motorcycle buying guide. A stock list could tell a rider what was available. The harder question was which bike to recommend and why.', 'Start with the rider.', 'helmet'],
  ['Behind the counter', 'What happens if the internet drops during a sale? I built offline sync into the dealership app so staff could keep recording changes and sync them later.', 'Keep the line moving.', 'receipt'],
  ['A helper on Windows', 'Some Palspace assignments need files on a computer. I packaged the Windows Companion to give a helper a way to do that local work.', 'From chat to desktop.', 'desktop'],
  ['Trusting the totals', 'I moved the data behind an Arabic dashboard to a new database. Before trusting a single chart, I checked every imported value against its source.', 'Check the numbers twice.', 'chart'],
  ['Building Replofy', 'As a founder, I have to decide where Aura’s job ends. Draft a reply? Yes. Approve a refund? That decision belongs to a teammate.', 'Leave room for a person.', 'mail']
];
const drawings = {
  helmet:'<use href="#helmet"/>',
  receipt:'<path fill="#fffdf5" d="M20 5h66v82l-9-6-7 6-8-6-9 6-8-6-8 6-9-6-8 6Z"/><path d="M31 17h24m-24 9h41M31 36h13m19 0h11M31 46h13m19 0h11m-43 8h43"/><circle fill="var(--accent)" cx="82" cy="64" r="20"/><path d="m71 65 8 8 15-18"/>',
  desktop:'<rect x="10" y="12" width="90" height="63" rx="5" fill="#fffdf5"/><path d="M11 24h88m-81-6h.2m6 0h.2m6 0h.2M46 76l-4 8h27l-5-8"/><path fill="var(--accent)" d="M55 30q2 17 22 19-20 1-22 19-1-18-22-19 21-2 22-19Z"/>',
  chart:'<path fill="#fffdf5" d="M10 8h87v76H10z"/><path d="M21 34h10v33H21zM43 46h10v21H43zM65 25h10v42H65zM18 74h68"/><circle cx="87" cy="27" r="19" fill="var(--accent)"/><path d="m78 27 6 6 13-14"/>',
  mail:'<path d="M7 27h94v55H7z" fill="#fffdf5"/><path d="M10 29l44 32 44-32M8 80l32-28m60 28L68 52"/><path fill="var(--accent)" d="M54 53C-5 19 46-9 54 17 67-9 113 19 54 53Z"/>'
};
const stops = all('.stops button');
let stopIndex = 0;
function showMilestone(i,animate=true) {
  stopIndex = (i+stops.length)%stops.length;
  stops.forEach((b,n)=>{
    b.setAttribute('aria-selected',n===stopIndex);
    b.tabIndex=n===stopIndex?0:-1;
  });
  const [title,paragraph,scribble,drawing] = milestones[stopIndex];
  $('#notebook').setAttribute('aria-labelledby','stop'+stopIndex);
  $('.note-copy').innerHTML=`<div class="note-art"><svg aria-hidden="true" viewBox="0 0 110 92">${drawings[drawing]}</svg><span>${scribble}</span></div><h3>${title}</h3><p>${paragraph}</p>`;
  $('.note-controls .micro').textContent = 'Page 0' + (stopIndex+1) + ' / 05';
  if (animate) {
    if (!reduced.matches) $('.note-copy').animate([
      {opacity:.05,transform:'perspective(900px) rotateY(-24deg) translateX(16px)'},
      {opacity:1,transform:'none'}],{duration:520,easing:'cubic-bezier(.15,.76,.15,1)'});
    playNote([220,246.94,293.66,329.63,392][stopIndex]);
  }
}
stops.forEach((stop,i)=>{
  stop.addEventListener('click',()=>showMilestone(i));
  stop.addEventListener('keydown',e=>{
    const keys={ArrowDown:i+1, ArrowUp:i-1, Home:0, End:stops.length-1};
    if(!Object.hasOwn(keys,e.key)) return;
    e.preventDefault();
    showMilestone(keys[e.key]);
    stops[stopIndex].focus();
  });
});
$('.earlier').onclick=()=>showMilestone(stopIndex-1);
$('.later').onclick=()=>showMilestone(stopIndex+1);
showMilestone(0,false);

// An original back-rank mate puzzle. The rook is preselected.
const board = $('.chessboard');
const feedback = $('.feedback');
const hint = $('.hint');
const pieces = {
  rook:'<path d="M8 6h6v6h7V6h6v6h7V6h6v12l-6 5v11l5 5v4H9v-4l5-5V23l-6-5Z"/><path d="M10 19h28m-24 5h20M14 34h20M9 39h30"/>',
  pawn:'<path d="M10 42v-4q0-5 8-8c-7-6-4-12 1-15-5-11 14-11 10 0 6 3 8 9 1 15 8 3 8 6 8 8v4Z"/><path d="M18 30h12"/>',
  king:'<path d="M24 3v13m-5-8h10M12 32C-2 18 11 10 19 19c-1-9 11-9 10 0 9-9 21 0 7 13l2 9H10Z"/><path d="M12 32q12-5 24 0m-25 4q12-4 26 0M19 19l5 10 5-10"/>'
};
let solved=false;
const position={g8:'black king',f7:'black pawn',g7:'black pawn',h7:'black pawn',a1:'white rook',g1:'white king',f2:'white pawn',g2:'white pawn',h2:'white pawn'};
function updateSquare(button) {
  const sq=button.dataset.square;
  const piece=position[sq];
  const [color,type]=(piece||'').split(' ');
  button.setAttribute('aria-label',sq+(piece?', '+piece:''));
  button.innerHTML=piece?'<svg class="'+color+'" aria-hidden="true" viewBox="0 0 48 48">'+pieces[type]+'</svg>':'';
}
for(let i=0;i<64;i++){
  const tile = document.createElement('button');
  tile.type='button';
  const file=i%8,rank=8-Math.floor(i/8);
  tile.dataset.square='abcdefgh'[file]+rank;
  tile.tabIndex=i===56?0:-1;
  tile.classList.toggle('dark',(file+rank)%2===1);
  updateSquare(tile);
  board.append(tile);
}
const squares = [...board.children];
const rook=squares[56],mate=squares[0];
rook.classList.add('selected');
board.addEventListener('keydown',e=>{
  const index=squares.indexOf(e.target);
  const to={ArrowLeft:index-1,ArrowRight:index+1,ArrowUp:index-8,ArrowDown:index+8}[e.key];
  if(to===undefined)return;
  e.preventDefault();
  if(squares[to] && (Math.abs(index-to)===8||Math.floor(to/8)===Math.floor(index/8)))squares[to].focus();
});
board.addEventListener('focusin',e=>squares.forEach(tile=>tile.tabIndex=tile===e.target?0:-1));
function moveRook(finish) {
  solved=finish;
  delete position[finish?'a1':'a8'];
  position[finish?'a8':'a1']='white rook';
  [rook,mate].forEach(updateSquare);
  rook.classList.toggle('selected',!finish);
  mate.classList.remove('hinted');
  mate.classList.toggle('selected',finish);
  board.classList.toggle('solved',finish);
  hint.textContent=finish?'Reset':'Hint';
  feedback.textContent=finish?'Ra8# · Checkmate! The pawns trap the king.':'Where should the rook land?';
  if(finish){
    playNote(493.88);
    if(!reduced.matches) $('svg',mate).animate([{transform:'translateY(875%)'},{transform:'translateY(0)'}],{duration:380,easing:'ease-out'});
  }
}
board.addEventListener('click',e=>{
  const tile=e.target.closest('button');
  if(solved||!tile)return;
  if(tile===mate) return moveRook(true);
  const sq=tile.dataset.square;
  feedback.textContent=tile===rook?'Rook selected. Pick its destination.':
    /^a[2-7]|^[b-f]1/.test(sq)?'The king is still safe. Try the back rank.':'The rook needs a clear, straight path.';
});
hint.addEventListener('click',()=>{
  if(solved)return moveRook(false);
  feedback.textContent='Look along the very top row.';
  mate.classList.add('hinted');
});
