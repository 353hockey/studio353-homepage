import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { violations } from './guard.mjs';
import { tileHTML, pageHTML, pageFor, mount, trim } from '../preview/site.js';
import { sections } from '../preview/projects.js';
import { fromVimeo, youtubeId } from '../lookup.mjs';

const at = p => fileURLToPath(new URL(p, import.meta.url));
const read = p => readFileSync(at(p), 'utf8');
const readFolder = dir => Object.fromEntries(readdirSync(dir).map(f => [f, readFileSync(`${dir}/${f}`, 'utf8')]));
const project = over => ({ title: 'A', client: '', year: 2026, still: '1-a', vertical: false, href: 'https://x.y/', ...over });
const SEAL = ':host{contain: layout paint}';

test('guard rejects navigation-affecting code', () => {
  for (const css of ['a{position:fixed}', 'a{z-index:99}', 'a{color:red!important}', 'a{margin-top:-1px}',
                     'a{top:-5px}', 'a{position: sticky}', 'a{transform:translateY(-90px)}', 'a{margin:-4px 0}', 'a{inset:-2px}'])
    assert.equal(violations({ 'site.css': SEAL + css }).length, 1, css);
  for (const js of ['document.body.append(x)', 'document.head.append(x)', 'document.querySelector("header")',
                    'document.documentElement.style.x=1', 'location.href="/"', 'document.createElement("style")',
                    'host.getRootNode()', 'window.open("/")', 'const d = document;', 'host.ownerDocument.body', 'globalThis.x=1',
                    'location.hash = "x"', 'location.hash="x"', 'location.hash += "x"', 'document.fonts.clear()'])
    assert.ok(violations({ 'site.js': js }).length >= 1, js);
});
test('guard allows a small lift inside the container, but never moves the container', () => {
  assert.deepEqual(violations({ 'site.css': SEAL + 'a{transform:translateY(-12px) scale(1.02)}' }), []);
  for (const css of ['a{transform:translateY(-17px)}', 'a{transform:translateY(-12vh)}', 'a{transform:translateX(-12px)}', 'a{transform:translate(0,-12px)}',
                     ':host{transform:translateY(-12px)}', ':host(:hover){transform:translateY(-12px)}', ':host{translate:0 4px}'])
    assert.ok(violations({ 'site.css': SEAL + css }).length >= 1, css);
});
test('guard allows reading the address hash and adding our own font', () =>
  assert.deepEqual(violations({ 'site.js': "if (location.hash === '#a') document.fonts.add(f);" }), []));
test('guard catches the bypasses found in review', () => {
  for (const css of [SEAL + ' :host{contain:none}', SEAL + ' a{position:/**/fixed}',
                     SEAL + ' a{translate:0 -200px}', '/* ' + SEAL + ' */ a{color:red}'])
    assert.ok(violations({ 'site.css': css }).length >= 1, css);
  for (const js of ["host.style.cssText='position:fixed'", "const s=host.closest('section');s.style.x=1", 'section.hidden=true',
                    'host.offsetParent.remove()', "import('https://x.y/z.js')", "import x from 'https://x.y/z.js'", 'host.closest("body")',
                    'd.showModal()', 'd.requestFullscreen()', 'd.showPopover()', 'const h = `<style>b{position:fixed}</style>`'])
    assert.ok(violations({ 'site.js': js }).length >= 1, js);
  assert.ok(violations({ 'x.mjs': '' }).length >= 1);
});
test('preview passes the guard', () => assert.deepEqual(violations(readFolder(at('../preview'))), []));
test('live passes the guard', () => assert.deepEqual(violations(readFolder(at('../live'))), []));
test('guard rejects a stylesheet that is not sealed', () =>
  assert.equal(violations({ 'site.css': 'p{color:red}' }).filter(v => v.includes('sealed')).length, 1));
test('mount seals the container with priority over page styles', async () => {
  const set = [];
  const host = { attachShadow: () => ({ lastElementChild: { querySelectorAll: () => [] } }), closest: () => null, style: { setProperty: (...a) => set.push(a) } };
  assert.equal(await mount(host, async () => '', []), true);
  assert.deepEqual(set[0], ['contain', 'layout paint', 'important']);
});

test('tileHTML escapes text and omits empty parts', () => {
  const html = tileHTML(project({ title: 'A & "B" <c>', href: '' }));
  assert.match(html, /A &amp; &quot;B&quot; &lt;c&gt;/);
  assert.doesNotMatch(html, /<a\b/);
  assert.match(html, /<p>2026<\/p>/);
});
test('tileHTML opens https links in a new tab and refuses others', () => {
  assert.match(tileHTML(project()), /<a class="card" href="https:\/\/x\.y\/" target="_blank" rel="noopener">/);
  assert.doesNotMatch(tileHTML(project({ href: 'javascript:alert(1)' })), /<a\b/);
});
test('every piece is a 4:5 tile, whatever the shape of the film', () => {
  for (const p of [project({ vertical: true }), project({ large: true }), project()])
    assert.match(tileHTML(p), /^<li><(a|div) class="card"[^>]*><span class="frame">/);
  assert.match(read('../preview/site.css'), /\.frame \{ display: block; aspect-ratio: 4 \/ 5;/);
});
test('the hover area is the list item and the moving card is inside it, linked or not', () => {
  assert.match(tileHTML(project()), /^<li><a class="card" /);
  assert.match(tileHTML(project({ href: '' })), /^<li><div class="card">/);
});
test('the hover effect is for real pointers only', () => {
  const css = read('../preview/site.css');
  const outside = css.replace(/@media \(hover: hover\) and \(pointer: fine\) \{[\s\S]*?\n\}/, '')
    .replace(/@media \(prefers-reduced-motion: no-preference\) and \(hover: hover\) and \(pointer: fine\).*/, '');
  assert.notEqual(outside, css);
  assert.doesNotMatch(outside, /translateY|li:hover|column:hover/);
});
test('landing has one column per section, so a third can be added', () => {
  const three = ['Sports', 'Music', 'Film'].map(name => ({ id: name.toLowerCase(), name, film: null, projects: [] }));
  const html = pageHTML(three, 'landing');
  assert.deepEqual([...html.matchAll(/href="#(\w+)"/g)].map(m => m[1]), ['sports', 'music', 'film']);
  assert.match(html, /--n:3/);
});
test('a section page shows only its own projects and a way back', () => {
  const list = [{ id: 'sports', name: 'Sports', film: null, projects: [project({ title: 'Goal' })] },
                { id: 'music', name: 'Music', film: null, projects: [project({ title: 'Song' })] }];
  const html = pageHTML(list, 'sports');
  assert.match(html, /Goal/); assert.doesNotMatch(html, /Song/); assert.match(html, /href="#"/);
});
test('an empty section says so instead of showing a blank page', () =>
  assert.match(pageHTML([{ id: 'music', name: 'Music', film: null, projects: [] }], 'music'), /Music projects are on the way\./));
test('pageFor falls back to the landing page for unknown addresses', () => {
  const list = [{ id: 'sports' }];
  assert.equal(pageFor('#sports', list), 'sports');
  for (const h of ['', '#', '#nope', '#constructor']) assert.equal(pageFor(h, list), 'landing');
});
test('landing is video only', () => assert.doesNotMatch(pageHTML(sections, 'landing'), /<img|poster=/));
test('work pages are images only, loaded as needed at the right size', () => {
  const html = pageHTML(sections, 'sports');
  assert.doesNotMatch(html, /data-vimeo|<iframe/);
  const imgs = html.match(/<img\b[^>]*>/g);
  assert.equal(imgs.length, sections.find(s => s.id === 'sports').projects.length);
  for (const img of imgs) for (const part of ['loading="lazy"', 'decoding="async"', 'alt=""', 'src="https://'])
    assert.ok(img.includes(part), part);
});
test('a project without an image shows a blue frame, not a broken image', () =>
  assert.doesNotMatch(tileHTML(project({ still: '' })), /<img/));
test('every project is complete, so one can be added by editing the list alone', () => {
  for (const { id, projects: own, parts } of sections) {
    const projects = parts ? parts.flatMap(part => part.projects) : own;
    for (const p of projects) {
      if (p.draft) { assert.ok(p.title, `${id}: draft without a title`); continue; }
      assert.ok(p.title && Number.isInteger(p.year), `${id}: ${p.title}`);
      assert.match(p.still, /^(\d+-[0-9a-f]{64}|https:\/\/\S+)$/, p.title);
      assert.match(p.href, /^https:\/\//, p.title);
    }
    const done = projects.filter(p => !p.draft);
    for (const key of ['still', 'href']) assert.equal(new Set(done.map(p => p[key])).size, done.length, `${id}: two projects share a ${key}`);
  }
  assert.ok(sections.find(s => s.id === 'sports').projects.length >= 11);
});
test('an image can also be a full address, such as YouTube or our own images folder', () => {
  const html = tileHTML(project({ still: 'https://i.ytimg.com/vi/a/maxresdefault.jpg' }));
  assert.match(html, /<img [^>]*src="https:\/\/i\.ytimg\.com\/vi\/a\/maxresdefault\.jpg">/);
  assert.doesNotMatch(html, /srcset|vimeocdn/);
  assert.match(tileHTML(project({})), /src="https:\/\/i\.vimeocdn\.com\/video\/[^>]* srcset="[^>]* sizes="/);
});
test('the grid is 4 across on desktop, 3 on tablets, 2 on phones, in list order', () => {
  const css = read('../preview/site.css');
  assert.match(css, /\.grid \{ list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat\(4, 1fr\);/);
  assert.match(css, /@media \(max-width: 1000px\) \{ \.grid \{ grid-template-columns: repeat\(3, 1fr\); \} \}/);
  assert.match(css, /\.grid \{ grid-template-columns: repeat\(2, 1fr\); gap: 28px 12px; \}/);
  // Only a piece with a web (Short Form) takes a whole row; every other tile is one cell.
  assert.doesNotMatch(css.replace('.grid li.spread { grid-column: 1 / -1;', ''), /\.large|\.wide|\.tall|grid-column: (?!2 \/ -1)/);
});
test('lookup turns a video link into what the list needs', () => {
  const vimeo = { title: 'V', width: 240, height: 426, upload_date: '2026-05-29 10:50:05', thumbnail_url: `https://i.vimeocdn.com/video/12-${'a'.repeat(64)}-d_200x150?region=us` };
  assert.deepEqual(fromVimeo(vimeo), { title: 'V', year: 2026, still: `12-${'a'.repeat(64)}`, vertical: true });
  assert.equal(fromVimeo({ ...vimeo, width: 426, height: 240 }).vertical, undefined);
  for (const u of ['https://youtu.be/sKd_z9JtFqY', 'https://www.youtube.com/watch?v=sKd_z9JtFqY&t=3', 'https://www.youtube.com/shorts/sKd_z9JtFqY'])
    assert.equal(youtubeId(u), 'sKd_z9JtFqY', u);
  assert.equal(youtubeId('https://www.instagram.com/reel/C8MX-_9uyzg/'), undefined);
});
for (const [why, css, list] of [['the stylesheet fails', async () => { throw new Error('offline'); }, undefined],
                                ['building the page fails', async () => '', [{ id: 'x' }, null]]])
  test(`mount leaves the plain text alone when ${why}`, async () => {
    let attached = false;
    assert.equal(await mount({ attachShadow() { attached = true; } }, css, list), false);
    assert.equal(attached, false);
  });
test('snippets are identical apart from the copy, and carry no page-wide code', () => {
  const [p, l] = ['preview', 'live'].map(n => read(`../snippets/${n}.html`));
  assert.equal(p.replace('/preview/site.js', '/live/site.js'), l);
  assert.match(p, /<script type="module">import\('https:\/\/353hockey\.github\.io\/studio353-homepage\/preview\/site\.js\?v=' \+ Math\.floor\(Date\.now\(\) \/ 60000\)\);<\/script>/);
  assert.doesNotMatch(p, /<style|<link|<iframe|document|window|location/);
  assert.equal(p.match(/<script/g).length, 1);
});
test('site.css and projects.js load with the same minute stamp as site.js, so an update shows within a minute', () => {
  const js = read('../preview/site.js');
  assert.match(js, /const v = new URL\(import\.meta\.url\)\.search;/);
  assert.match(js, /fetch\(new URL\(`\.\/site\.css\$\{v\}`, import\.meta\.url\)\)/);
  assert.match(js, /import\(new URL\(`\.\/projects\.js\$\{v\}`, import\.meta\.url\)\)/);
  assert.doesNotMatch(js, /from '\.\/projects\.js'/);
});
test('guard allows only the same-folder projects.js load, no other import()', () => {
  assert.deepEqual(violations({ 'site.js': 'const v = 1; await import(new URL(`./projects.js${v}`, import.meta.url));' }), []);
  for (const js of ["import(new URL(`https://x.y/z.js${v}`, import.meta.url))", "import(new URL(`./projects.js${v}`, 'https://x.y/'))", "import(new URL(`./other.js${v}`, import.meta.url))"])
    assert.ok(violations({ 'site.js': js }).length >= 1, js);
});
test('a film is never revealed on a timer, only when it plays', () =>
  assert.doesNotMatch(read('../preview/site.js'), /setTimeout\(on/));
test('hovering lifts one project and never changes the others', () => {
  const css = read('../preview/site.css');
  assert.doesNotMatch(css, /grayscale|:has\(|\.lit/);
  for (const rule of css.match(/[^{}]+\{[^{}]*\}/g)) if (/:focus/.test(rule)) assert.doesNotMatch(rule, /transform|--lift/);
  assert.doesNotMatch(read('../preview/site.js'), /pointermove|lightUp/);
});
const squarespace = children => {
  const cell = { style: {} }, engine = { style: {}, children: Array(children).fill(cell) };
  return { cell, engine, closest: q => ({ '.fe-block': cell, '.fluid-engine': engine })[q] ?? null };
};
test('trim lets our block end where its content ends', () => {
  const page = squarespace(1);
  trim(page);
  assert.deepEqual([page.engine.style, page.cell.style], [{ gridTemplateRows: 'auto' }, { gridRow: '1' }]);
});
test('trim leaves a section alone if anything else is in it, or if it is not Squarespace', () => {
  const page = squarespace(2);
  trim(page);
  assert.deepEqual([page.engine.style, page.cell.style], [{}, {}]);
  trim({ closest: () => null });
});
test('guard allows trimming our own block and nothing more', () => {
  const ok = "const cell = host.closest('.fe-block');\nconst engine = host.closest('.fluid-engine');\nif (engine.children.length !== 1) return;\nengine.style.gridTemplateRows = 'auto';\ncell.style.gridRow = '1';";
  assert.deepEqual(violations({ 'site.js': ok }), []);
  for (const js of ["engine.style.position = 'fixed'", 'cell.remove()', 'engine.children[0].remove()', "cell.style.zIndex = '99'", "engine.style.gridTemplateRows = '1px'",
                    "const cell = host.closest('#header');", "const engine = host.closest('body');", 'const x = engine', 'f(cell)'])
    assert.ok(violations({ 'site.js': js }).length >= 1, js);
});
test('screens cross-fade over half a second, in the script and the stylesheet alike', () => {
  assert.match(read('../preview/site.js'), /const FADE = 500;/);
  const css = read('../preview/site.css');
  assert.match(css, /\.arriving \{ animation: arrive \.5s/);
  assert.match(css, /\.leaving \{[^}]*animation: leave \.5s/);
  assert.match(css, /prefers-reduced-motion: reduce\)[^@]*\.arriving, \.leaving \{ animation: none; \}/);
});
test('each side of the landing page responds to hover, film or not', () => {
  const css = read('../preview/site.css');
  assert.match(css, /\.column:hover \.word \{ transform:/);
  assert.match(css, /\.column:hover \.film \{ transform: scale\(/);
});
test('returning to the landing page never focuses a side, which would look like a stuck hover', () => {
  assert.doesNotMatch(read('../preview/site.js'), /querySelector\('h1, a'\)/);
  assert.match(read('../preview/site.js'), /querySelector\('h1'\)\?\.focus/);
});
test('the portfolio sits on a visible pale blue, and the landing words stay near-white', () => {
  const host = read('../preview/site.css').match(/:host \{[^}]*\}/)[0];
  assert.match(host, /--tint: #eaf1ff;/);
  assert.match(host, /background: var\(--tint\);/);
  assert.match(host, /--paper: #f9fbff;/);
});
test('the page tint snippet colors the page sections, the footer and the menu bar behind the links, nothing else', () => {
  const css = read('../snippets/page-tint.html');
  assert.equal(css.trim(), '<style>:is(main, #footer-sections) .page-section :is(.section-background, .section-border), #header .header-background-solid { background-color: #EAF1FF; }</style>');
});
test('the landing page opens with the intro above the split, close under the menu', () => {
  const html = pageHTML(sections, 'landing');
  assert.match(html, /^<header class="intro"><p><span class=\"name\">Alexander Gibian is a<\/span> NYC based director, videographer and editor\.<\/p><\/header><div class="split"/);
  assert.match(read('../preview/site.css'), /\.intro \{ padding: 0 4vw 4vh; \}/);
  assert.match(read('../preview/site.css'), /\.intro \.name \{ color: #000; \}/);
  assert.doesNotMatch(pageHTML(sections, 'sports'), /class="intro"/);
});
test('project names and the line under them read large on the section pages', () => {
  const css = read('../preview/site.css');
  assert.match(css, /\nh2 \{ margin: 12px 0 4px; font-size: 19px;/);
  assert.match(css, /\.grid p \{ margin: 0; font: italic 21px\/1\.25 var\(--serif\); \}/);
});
test('the section name and Back read larger at the top of a section page', () => {
  const css = read('../preview/site.css');
  assert.match(css, /\nh1 \{ margin: 0; font-size: clamp\(28px, 3vw, 46px\);/);
  assert.match(css, /\.bar a \{ font: italic clamp\(26px, 2.2vw, 34px\) var\(--serif\);/);
});
test('the line under a title reads client, role – year', () => {
  assert.match(tileHTML(project({ client: 'Wareham Gatemen', role: 'DP, Director, Editor', year: 2024 })), /<p>Wareham Gatemen, DP, Director, Editor – 2024<\/p>/);
  assert.match(tileHTML(project({ client: 'Nash Pictures', year: 2024 })), /<p>Nash Pictures – 2024<\/p>/);
  assert.match(tileHTML(project({ client: '', role: 'Editor', year: 2025 })), /<p>Editor – 2025<\/p>/);
});
test('a piece can have a short silent loop, loaded only when its tile is on screen, over its still', () => {
  const html = tileHTML(project({ loop: 'https://x.y/a.mp4' }));
  assert.match(html, /<img [^>]*>/);
  const video = html.match(/<video\b[^>]*>/)?.[0];
  assert.ok(video, 'no video');
  for (const part of ['muted', 'loop', 'playsinline', 'preload="none"', 'data-src="https://x.y/a.mp4"', 'aria-hidden="true"'])
    assert.ok(video.includes(part), part);
  assert.doesNotMatch(video, /\ssrc=|autoplay/);
  assert.doesNotMatch(tileHTML(project({})), /<video/);
  assert.doesNotMatch(tileHTML(project({ loop: 'http://x.y/a.mp4' })), /<video/);
});
test('a loop shows only once it is really playing, and never for people who ask for less motion', () => {
  const css = read('../preview/site.css'), js = read('../preview/site.js');
  assert.match(css, /\.frame video \{[^}]*position: absolute;[^}]*opacity: 0;/);
  assert.match(css, /\.frame video\.on \{ opacity: 1; \}/);
  assert.match(js, /function playLoops[\s\S]*prefers-reduced-motion[\s\S]*'playing'/);
});
test('a landing side can play our own silent loop, loaded the same way as the tiles, dimmed like a film', () => {
  const list = [{ id: 'sports', name: 'Sports', film: { loop: 'https://x.y/a.mp4' }, projects: [] }];
  const html = pageHTML(list, 'landing');
  const video = html.match(/<video\b[^>]*>/)?.[0];
  assert.ok(video, 'no video');
  for (const part of ['muted', 'loop', 'playsinline', 'preload="none"', 'data-src="https://x.y/a.mp4"', 'aria-hidden="true"'])
    assert.ok(video.includes(part), part);
  assert.doesNotMatch(html, /<iframe|data-vimeo|\ssrc=|autoplay/);
  const css = read('../preview/site.css');
  assert.match(css, /\.column \.film:is\(\[data-vimeo\], \[data-loop\]\)::after/);
  assert.match(css, /\.film video \{[^}]*object-fit: cover;[^}]*opacity: 0;/);
  assert.match(css, /\.film video\.on \{ opacity: 1; \}/);
});
test('the Sports side of the landing page plays the Boston University Hockey loop', () =>
  assert.match(sections.find(s => s.id === 'sports').film.loop, /^https:\/\/353hockey\.github\.io\/studio353-homepage\/images\/boston-university-hockey-landing\.mp4$/));
test('a section can be split into named parts, each with its own grid, in list order', () => {
  const list = [{ id: 'music', name: 'Music', film: null, parts: [
    { name: 'Short Form', projects: [project({ title: 'Clip' })] },
    { name: 'Music Videos', projects: [project({ title: 'Song' }), project({ title: 'Tune' })] }] }];
  const html = pageHTML(list, 'music');
  assert.deepEqual([...html.matchAll(/<h2 class="part">([^<]*)<\/h2>/g)].map(m => m[1]), ['Short Form', 'Music Videos']);
  assert.equal(html.match(/<ul class="grid">/g).length, 2);
  assert.ok(html.indexOf('Clip') < html.indexOf('Music Videos') && html.indexOf('Music Videos') < html.indexOf('Song'));
  assert.match(html, /<h1 tabindex="-1">Music<\/h1><a href="#">Back<\/a>/);
});
test('an empty part says so under its own name', () => {
  const html = pageHTML([{ id: 'music', name: 'Music', film: null, parts: [{ name: 'Short Form', projects: [] }, { name: 'Music Videos', projects: [] }] }], 'music');
  assert.equal(html.match(/<p class="none">On the way\.<\/p>/g).length, 2);
});
test('Music is split into Short Form, then Music Videos', () =>
  assert.deepEqual(sections.find(s => s.id === 'music').parts.map(p => p.name), ['Short Form', 'Music Videos']));
test('a part name reads as a heading of its own, not as a project title', () =>
  assert.match(read('../preview/site.css'), /h2\.part \{[^}]*letter-spacing: \.15em;/));
const WEB = ['https://x.y/1.mp4', 'https://x.y/2.mp4', 'https://x.y/3.mp4', 'https://x.y/4.mp4', 'https://x.y/5.mp4'];
test('a piece with a web takes a whole row: the piece, its numbers, then five clips ready to fan out to the right', () => {
  const html = tileHTML(project({ loop: 'https://x.y/a.mp4', stats: ['48M views', '2.1M likes', '900 shares'], web: [{ loop: WEB[0], href: 'https://tiktok.com/1' }, ...WEB.slice(1, 4), { loop: WEB[4], stat: '12M views' }] }));
  assert.match(html, /^<li class="spread"><a class="card" /);
  assert.match(html, /<p class="stats"><span class="stat"><b>48<i>M<\/i><\/b> total views<\/span><span class="stat"><b>2\.1<i>M<\/i><\/b> total likes<\/span><span class="stat"><b>900<\/b> total shares<\/span><\/p>/);
  const web = html.match(/<span class="web">[\s\S]*<\/span><\/li>$/)?.[0] ?? '';
  // Each small clip is its own link when it has one, opening in a new tab; the videos themselves are decoration.
  assert.match(web, /^<span class="web"><a class="clip" href="https:\/\/tiktok\.com\/1" target="_blank" rel="noopener" aria-label="A, clip 1" style="--i:0"><video [^>]*aria-hidden="true"/);
  assert.match(web, /<span class="clip" style="--i:1"><video /);
  assert.doesNotMatch(tileHTML(project({ web: [{ loop: WEB[0], href: 'javascript:alert(1)' }] })), /javascript:|<a class="clip"/);
  assert.equal(web.match(/<video\b/g)?.length, 5);
  for (const url of WEB) assert.ok(web.includes(`data-web-src="${url}"`), url);
  assert.deepEqual([...web.matchAll(/--i:(\d)/g)].map(m => +m[1]), [0, 1, 2, 3, 4]);
  assert.doesNotMatch(web, /class="stat"/, 'no numbers under the small clips');
  assert.doesNotMatch(web, /\sdata-src=|\ssrc=|autoplay|<line/);
  assert.doesNotMatch(tileHTML(project({})), /class="(web|spread|stats)"/);
  assert.doesNotMatch(tileHTML(project({ web: WEB })), /class="stats"/);
});
test('the web clips load only when a pointer hovers, a keyboard reaches or a finger taps the piece, never for people who ask for less motion', () => {
  const js = read('../preview/site.js');
  assert.match(js, /function playWebs[\s\S]*prefers-reduced-motion[\s\S]*pointerenter[\s\S]*pointerleave/);
  // Phones: the first tap opens the fan instead of following the piece's link; a tap on a clip follows that clip's link;
  // a tap anywhere else closes it. Keyboards open it on focus.
  // Only a clip with its own link takes the tap; a second tap anywhere else on the piece closes the fan.
  assert.match(js, /if \(links\.some\(a => a\.contains\(e\.target\)\)\) return;/);
  assert.match(js, /e\.preventDefault\(\); li\.classList\.contains\('open'\) \? close\(\) : open\(\);/);
  assert.match(js, /view\.addEventListener\('click', closeOthers\)/);
  assert.match(js, /addEventListener\('focusin', open\)/);
  assert.match(js, /stopWebs\(\)/);
});
test('on hover the base picture and its numbers go away completely and the clips fan out to the right, on a real pointer, once ready', () => {
  const css = read('../preview/site.css');
  const hover = css.match(/@media \(hover: hover\) and \(pointer: fine\) \{[\s\S]*?\n\}/)[0];
  assert.match(hover, /\.grid li\.spread\.ready:hover \.frame \{ opacity: 0; \}/);
  // The numbers stay, and slide down level with the name (translate, so nothing below moves).
  assert.match(hover, /\.grid li\.spread\.ready:hover \.stats \{ translate: 0 calc\(var\(--f\) \/ 2 \+ 12px \+ var\(--h\) \/ 2\); \}/);
  assert.match(css, /\.spread \.stats \{[^}]*align-self: start; margin-top: calc\(var\(--f\) \/ 2 - var\(--h\) \/ 2\);[^}]*transition: translate/);
  assert.match(read('../preview/site.js'), /li\.classList\.add\('ready'\)/);
  assert.match(hover, /\.grid li\.ready:hover \.clip \{ left: calc\(var\(--i\) \* \(\(100% - 64px\) \/ 5 \+ 16px\)\); opacity: 1; pointer-events: auto; \}/);
  // Opened by a tap or the keyboard: the same fan, outside the hover-only block.
  const outside = css.replace(hover, '');
  assert.match(outside, /\.grid li\.spread\.ready\.open \.frame \{ opacity: 0; \}/);
  assert.match(outside, /\.grid li\.ready\.open \.clip \{ left: calc\(var\(--i\) \* \(\(100% - 64px\) \/ 5 \+ 16px\)\); opacity: 1; pointer-events: auto; \}/);
  assert.match(css, /\.web \{[^}]*pointer-events: none;/);
  assert.match(css, /\.web \.clip \{[^}]*left: 0;[^}]*opacity: 0;/);
  assert.match(css, /\.spread \.card \{ --lift: none; \}/);
});
test('the numbers read large beside the piece, on phones too', () => {
  const css = read('../preview/site.css');
  assert.match(css, /\.grid li\.spread \{ grid-column: 1 \/ -1;[^}]*grid-template-columns: repeat\(4, 1fr\);/);
  assert.match(css, /\.spread \.stats \{ grid-column: 2 \/ -1;/);
  assert.match(css, /\.stat b \{[^}]*font: 700 clamp\(/);
  assert.match(css, /@media \(max-width: 767px\) \{[\s\S]*\.grid li\.spread \{ grid-template-columns: repeat\(2, 1fr\); --cols: 2; \}/);
});
test('Short Form opens with Chance Emerson, a web of five clips', () => {
  const p = sections.find(s => s.id === 'music').parts[0].projects[0];
  assert.equal(p.title, 'Chance Emerson');
  assert.match(tileHTML(p), /<h2>Chance Emerson<\/h2><p>Director, DP, Editor – 2026<\/p>/);
  assert.equal(p.web.length, 5);
});
test('a draft never goes live: promote refuses while one is in the preview, and live has none', () => {
  assert.match(read('../promote.sh'), /grep -q 'draft: true' preview\/projects\.js && \{ echo/);
  assert.doesNotMatch(read('../live/projects.js'), /draft: true/);
});
test('the numbers are black with the M or K in blue, shrinking to the name size on hover, and the piece name reads larger in its row', () => {
  const css = read('../preview/site.css');
  assert.match(css, /\.stat b \{[^}]*color: #000;/);
  assert.match(css, /\.stat b i \{ font-style: normal; color: var\(--blue\); \}/);
  const hover = css.match(/@media \(hover: hover\) and \(pointer: fine\) \{[\s\S]*?\n\}/)[0];
  assert.match(hover, /\.grid li\.spread\.ready:hover \.stat b \{ font-size: clamp\(20px, 1\.8vw, 28px\); \}/, 'numbers shrink to the name size on hover');
  assert.match(css, /\.stat b \{[^}]*transition: font-size/);
  assert.match(css, /\.spread h2 \{ font-size: clamp\(20px, 1\.8vw, 28px\); white-space: nowrap; \}/);
  assert.match(css, /@media \(max-width: 767px\) \{[\s\S]*\.spread h2 \{ white-space: normal; \}/);
  assert.doesNotMatch(css, /\.web \.stat/);
});
test('the Music side of the landing page plays the music portfolio loop', () =>
  assert.equal(sections.find(s => s.id === 'music').film?.loop, 'https://353hockey.github.io/studio353-homepage/images/music-landing.mp4'));
test('the two sides of the landing page meet with no line between them', () =>
  assert.match(read('../preview/site.css'), /\.split \{[^}]*gap: 0;/));
test('on phones the opened fan is a row of clips as tall as the piece, to swipe through, with the numbers small at the bottom', () => {
  const phone = read('../preview/site.css').match(/@media \(max-width: 767px\) \{[\s\S]*?\n\}/)[0];
  assert.match(phone, /\.spread \.web \{ height: var\(--f\); overflow-x: auto;/);
  assert.match(phone, /\.web \.clip \{ width: calc\(var\(--f\) \* \.8\); \}/);
  assert.match(phone, /\.grid li\.ready\.open \.clip \{ left: calc\(var\(--i\) \* \(var\(--f\) \* \.8 \+ 12px\)\); \}/);
  assert.match(phone, /\.grid li\.open \.web \{ pointer-events: auto; \}/);
  assert.match(phone, /\.grid li\.spread\.ready\.open \.stats \{ align-self: end; translate: none; \}/);
  assert.doesNotMatch(phone, /\.stats \{[^}]*opacity: 0/);
});
test('the intro has one blue line, under the words', () => {
  const rule = read('../preview/site.css').match(/\.intro p \{[^}]*\}/)[0];
  assert.doesNotMatch(rule, /border-top/);
  assert.match(rule, /border-bottom: 3px solid var\(--blue\)/);
});
test('each of Chance Emerson’s five fan clips links to its own post, in the owner’s order', () => {
  const p = sections.find(s => s.id === 'music').parts[0].projects[0];
  assert.deepEqual(p.web.map(c => c.href), [
    'https://drive.google.com/file/d/1yQXJ8JhwQu_cAcOkLpcNd2Cmz9ppSVQ6/view?usp=sharing',
    'https://www.tiktok.com/@chance__emerson/video/7703615972086762783',
    'https://www.tiktok.com/@chance__emerson/video/7706978959753301278',
    'https://www.instagram.com/reel/DgGjv6Qv-Po/',
    'https://www.instagram.com/reel/De2meNopTdg/']);
});
