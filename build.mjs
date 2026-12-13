import assert from 'node:assert/strict';
import {copyFile, mkdir, readFile, rm, writeFile} from 'node:fs/promises';
import {extname} from 'node:path';
import './projects.js';

const read = path => readFile(path, 'utf8');
const source = await read('index.html');
const site = new URL((process.env.SITE_URL || 'https://theaipro.github.io/protofolio').replace(/\/+$/, '') + '/');
const styles = ['styles.css', 'chapters.css', 'navigation.css'];
const scripts = ['projects.js', 'main.js'];
const licenses = ['dm-sans', 'caveat', 'fraunces', 'plex'].map(font => 'assets/' + font + '-OFL.txt');
const files = new Map(await Promise.all([...styles, ...scripts].map(async path => [path, await read(path)])));
const assets = new Set([source, ...files.values()].join('\n').match(/\.\/assets\/[\w.-]+/g));
const slugs = Object.keys(projectCatalog);
const workPath = slug => 'work/' + slug + '.html';
const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const stripPreload = html => html.replace(/\s*<link rel="preload"[^>]*>/g, '');

function validate() {
  const cards = [...source.matchAll(/href="#work\/([a-z-]+)" data-case="([a-z-]+)"/g)];
  assert(cards.length > 0, 'Expected project cards');
  assert.deepEqual(cards.map(([, slug]) => slug).sort(), [...slugs].sort(), 'Check project cards against projects.js');
  for (const [, slug, key] of cards) {
    assert.equal(key, slug, 'Card link and project key must match');
    const {albums, example} = projectCatalog[key];
    assert(example.steps.length, 'Missing example for ' + key);
    for (const album of albums) {
      assert(source.includes('<span data-album="' + album + '"'), 'Missing gallery images for ' + album);
      assert(source.includes('<button data-album="' + album + '"'), 'Missing filter for ' + album);
    }
  }
  for (const file of files.keys()) assert(source.includes('"./' + file + '"'), 'Missing reference to ' + file);
}

function metadata(html, path) {
  const url = new URL(path, site).href;
  const title = html.match(/<title>(.*?)<\/title>/)[1];
  const description = html.match(/<meta name="description" content="([^"]+)"/)[1];
  return html.replace('</head>', () => `  <link rel="canonical" href="${url}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${url}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:image" content="${new URL('assets/share.jpg', site)}">
  <meta property="og:image:alt" content="Ibrahim Mustafa, AI product engineer and founder of Replofy">
  <meta name="twitter:card" content="summary_large_image">
</head>`);
}

function projectPage(slug) {
  const {title, headline, contribution, detail} = projectCatalog[slug];
  const fallback = `<noscript>
    <main class="wrap chapter">
      <a class="text-link" href="../index.html#work">All projects</a>
      <div class="reader-hero"><div><h1>${escape(title)}</h1><p>${escape(headline)}</p></div>
        <div class="engineering"><p>${escape(contribution)}</p><p>${escape(detail)}</p></div>
      </div>
    </main>
  </noscript>`;
  const html = stripPreload(source)
    .replace(/<title>.*?<\/title>/, () => '<title>' + escape(title) + ' — Ibrahim Mustafa</title>')
    .replace(/<meta name="description".*?>/, () => '<meta name="description" content="' + escape(headline) + '">')
    .replaceAll('="./', '="../')
    .replace('<body>', '<body data-project="' + slug + '">')
    .replace('<main id="portfolio">', () => fallback + '\n  <main id="portfolio" hidden>')
    .replace('fetchpriority="high"', 'loading="lazy"')
    .replace('fetchpriority="low"', 'loading="lazy"');
  return metadata(html, workPath(slug));
}

async function buildSite() {
  // Only ship files referenced by this edition. Remove stale pages from earlier builds.
  await rm('dist', {recursive:true, force:true});
  await mkdir('dist/work', {recursive:true});
  await mkdir('dist/assets');
  const publicFiles = [...files.keys(), ...assets, ...licenses, 'assets/share.jpg'];
  await Promise.all(publicFiles.map(path => copyFile(path, 'dist/' + path)));
  const home = source.replace(/href="#work\/([a-z-]+)"/g, (_, slug) => 'href="./' + workPath(slug) + '"');
  await writeFile('dist/index.html', metadata(home, ''));
  for (const slug of slugs) await writeFile('dist/' + workPath(slug), projectPage(slug));
  const urls = ['', ...slugs.map(workPath)].map(path => '  <url><loc>' + new URL(path, site) + '</loc></url>');
  await writeFile('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>\n`);
  console.log('Built home and %d projects for %s', slugs.length, site.href);
}

async function buildPortable() {
  const mime = {'.png':'image/png', '.svg':'image/svg+xml', '.jpg':'image/jpeg', '.webp':'image/webp', '.woff2':'font/woff2', '.pdf':'application/pdf'};
  let html = stripPreload(source).replaceAll('href="./assets/Ibrahim-Mustafa-CV.pdf" download', 'href="./assets/Ibrahim-Mustafa-CV.pdf" download="Ibrahim-Mustafa-CV.pdf"');
  for (const path of styles) {
    html = html.replace(`<link rel="stylesheet" href="./${path}">`, () => '<style>' + files.get(path) + '</style>');
  }
  for (const path of scripts) html = html.replace(`<script defer src="./${path}"></script>`, '');
  const js = scripts.map(path => files.get(path)).join('\n');
  html = html.replace('</body>', () => '<script>' + js + '</script>\n</body>');
  const embedded = new Map();
  for (const path of assets) {
    const type = mime[extname(path)];
    assert(type, 'Missing MIME type for ' + path);
    embedded.set(path, 'data:' + type + ';base64,' + (await readFile(path)).toString('base64'));
  }
  html = html.replace(/\.\/assets\/[\w.-]+/g, path => embedded.get(path));
  const notices = await Promise.all(licenses.map(read));
  html = html.replace('</head>', () => '<!-- Font licenses\n' + notices.join('\n').replaceAll('--','- -') + '\n-->\n</head>');
  await mkdir('output', {recursive:true});
  await writeFile('output/Ibrahim-Mustafa-Portfolio.html', html);
}

validate();
if (!process.argv.includes('--standalone')) await buildSite();
if (!process.argv.includes('--site-only')) await buildPortable();
