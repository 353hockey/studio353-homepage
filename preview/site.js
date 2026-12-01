// The snippet asks for site.js?v=<minute>. The other files get the same stamp, so no browser or server
// serves a copy more than a minute old, and old and new files never mix.
const v = new URL(import.meta.url).search;

const esc = s => String(s).replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ratio = p => (p.vertical ? 9 / 16 : 16 / 9);
// A landing film is either a Vimeo number or our own silent loop (loaded by playLoops, like the tiles).
const filmHTML = p => p.loop?.startsWith('https://')
  ? `<span class="film" data-loop><video muted loop playsinline preload="none" aria-hidden="true" tabindex="-1" data-src="${esc(p.loop)}"></video></span>`
  : `<span class="film" style="--r:${ratio(p)}"${p.vimeo ? ` data-vimeo="${esc(p.vimeo)}"` : ''}></span>`;

const FADE = 500; // Milliseconds. Matches .arriving and .leaving in site.css.

// Image widths needed to fill a 4:5 tile (4, 3 or 2 across, as in site.css). A landscape still is cropped at the sides, so it needs to be wider.
const SIZES = {
  vertical: '(max-width: 767px) 46vw, (max-width: 1000px) 31vw, 23vw',
  landscape: '(max-width: 767px) 100vw, (max-width: 1000px) 69vw, 51vw',
};
function stillHTML(p) {
  if (!p.still) return '';
  if (p.still.startsWith('https://')) return `<img alt="" loading="lazy" decoding="async" src="${esc(p.still)}">`;
  const url = w => `https://i.vimeocdn.com/video/${esc(p.still)}-d_${w}`;
  return `<img alt="" loading="lazy" decoding="async" src="${url(640)}" srcset="${[320, 640, 960, 1280].map(w => `${url(w)} ${w}w`).join(', ')}" sizes="${SIZES[p.vertical ? 'vertical' : 'landscape']}">`;
}

// A short silent loop over the still. No address until the tile is on screen (playLoops).
const loopHTML = p => p.loop?.startsWith('https://') ? `<video muted loop playsinline preload="none" aria-hidden="true" tabindex="-1" data-src="${esc(p.loop)}"></video>` : '';

// Totals that sell a piece ("48M views"): the number reads large in blue with its M or K in black,
// and "total views" small underneath.
const statHTML = s => {
  const [n, ...rest] = String(s).split(' '), [, digits, unit] = n.match(/^([\d.,]*)(.*)$/);
  return `<span class="stat"><b>${esc(digits)}${unit ? `<i>${esc(unit)}</i>` : ''}</b> total ${esc(rest.join(' '))}</span>`;
};
const statsHTML = p => (p.stats?.length ? `<p class="stats">${p.stats.map(statHTML).join('')}</p>` : '');

// Web: up to five more clips, each a loop address or { loop, href }. They wait stacked under the piece and fan
// out to the right across its row (--i is each clip's place). A clip with an https link is its own link.
const webHTML = p => {
  const clips = (Array.isArray(p.web) ? p.web : []).map(c => (typeof c === 'string' ? { loop: c } : c ?? {}))
    .filter(c => String(c.loop).startsWith('https://')).slice(0, 5);
  if (!clips.length) return '';
  return `<span class="web">${clips.map((c, i) => {
    const video = `<video muted loop playsinline preload="none" tabindex="-1" aria-hidden="true" data-web-src="${esc(c.loop)}"></video>`;
    return /^https:\/\//.test(c.href ?? '')
      ? `<a class="clip" href="${esc(c.href)}" target="_blank" rel="noopener" aria-label="${esc(p.title)}, clip ${i + 1}" style="--i:${i}">${video}</a>`
      : `<span class="clip" style="--i:${i}">${video}</span>`;
  }).join('')}</span>`;
};

export function tileHTML(p) {
  const body = `<span class="frame">${stillHTML(p)}${loopHTML(p)}</span><h2>${esc(p.title)}</h2><p>${[[p.client, p.role].filter(Boolean).join(', '), p.year].filter(Boolean).map(esc).join(' – ')}</p>`;
  const card = /^https:\/\//.test(p.href) ? `<a class="card" href="${esc(p.href)}" target="_blank" rel="noopener">${body}</a>` : `<div class="card">${body}</div>`;
  const web = webHTML(p);
  return web ? `<li class="spread">${card}${statsHTML(p)}${web}</li>` : `<li>${card}</li>`;
}

const INTRO = '<header class="intro"><p><span class="name">Alexander Gibian is a</span> NYC based director, videographer and editor.</p></header>';

export const pageFor = (hash, list) => (list.some(s => `#${s.id}` === hash) ? hash.slice(1) : 'landing');

export function pageHTML(list, id) {
  const section = list.find(s => s.id === id);
  if (!section) {
    return `${INTRO}<div class="split" style="--n:${list.length}">${list.map(s =>
      `<a class="column" href="#${esc(s.id)}">${filmHTML(s.film ?? {})}<span class="word">${esc(s.name)}</span></a>`).join('')}</div>`;
  }
  const grid = (projects, empty) => projects.length ? `<ul class="grid">${projects.map(tileHTML).join('')}</ul>` : `<p class="none">${empty}</p>`;
  // A section is one grid, or named parts (Short Form, Music Videos…), each with its own grid, in list order.
  const body = section.parts
    ? section.parts.map(part => `<section class="part"><h2 class="part">${esc(part.name)}</h2>${grid(part.projects, 'On the way.')}</section>`).join('')
    : grid(section.projects, `${esc(section.name)} projects are on the way.`);
  return `<div class="work"><div class="bar"><h1 tabindex="-1">${esc(section.name)}</h1><a href="#">Back</a></div>${body}</div>`;
}

// Tile loops load when on screen and pause when off it. The still shows until one is really playing.
function playLoops(view) {
  const loops = view.querySelectorAll('video[data-src]');
  if (!loops.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  const observer = new IntersectionObserver(entries => entries.forEach(({ target: loop, isIntersecting }) => {
    if (!isIntersecting) { loop.pause(); return; }
    if (!loop.src) {
      loop.addEventListener('playing', () => loop.classList.add('on'), { once: true });
      loop.src = loop.dataset.src;
    }
    loop.play().catch(() => {});
  }), { rootMargin: '10% 0px' });
  loops.forEach(l => observer.observe(l));
  return () => observer.disconnect();
}

// Web clips load the first time the piece is hovered, reached by keyboard or tapped, and pause when it closes.
// The row fans out (class ready) only once every clip has a frame to show. Hover fans it out on a computer;
// class open does the same for a tap or the keyboard. On a phone the first tap opens the fan instead of following
// the piece's link, a tap on a clip with a link follows it, and a second tap anywhere else closes it.
function playWebs(view) {
  const items = [...view.querySelectorAll('.grid li')].filter(li => li.querySelector('.web'));
  if (!items.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  const hover = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const closers = [];
  const offs = items.map(li => {
    const web = li.querySelector('.web'), clips = [...web.querySelectorAll('video')], links = [...web.querySelectorAll('a.clip')];
    const load = () => {
      clips.forEach(c => { if (!c.src) c.src = c.dataset.webSrc; c.play().catch(() => {}); });
      if (li.classList.contains('ready')) return;
      Promise.all(clips.map(c => c.readyState >= 2 || new Promise(done => c.addEventListener('loadeddata', done, { once: true }))))
        .then(() => li.classList.add('ready'));
    };
    const pause = () => { if (!li.classList.contains('open')) clips.forEach(c => c.pause()); };
    const open = () => { li.classList.add('open'); load(); };
    const close = () => { li.classList.remove('open'); pause(); };
    const tap = e => {
      if (links.some(a => a.contains(e.target))) return;
      if (!hover) { e.preventDefault(); li.classList.contains('open') ? close() : open(); }
    };
    const blur = e => { if (!li.contains(e.relatedTarget)) close(); };
    closers.push(e => { if (!li.contains(e.target)) close(); });
    li.addEventListener('click', tap);
    if (hover) {
      li.addEventListener('pointerenter', load);
      li.addEventListener('pointerleave', pause);
      li.addEventListener('focusin', open);
      li.addEventListener('focusout', blur);
    }
    return () => {
      li.removeEventListener('click', tap);
      li.removeEventListener('pointerenter', load);
      li.removeEventListener('pointerleave', pause);
      li.removeEventListener('focusin', open);
      li.removeEventListener('focusout', blur);
      close();
    };
  });
  const closeOthers = e => closers.forEach(c => c(e));
  view.addEventListener('click', closeOthers);
  return () => { view.removeEventListener('click', closeOthers); offs.forEach(off => off()); };
}

// Landing films load near the screen and unload when they leave. Blue shows until one is really playing.
const VIMEO = 'https://player.vimeo.com';
function playFilms(view) {
  const stopLoops = playLoops(view), stopWebs = playWebs(view);
  const films = view.querySelectorAll('.film[data-vimeo]');
  if (!films.length) return () => { stopLoops(); stopWebs(); };
  const observer = new IntersectionObserver(entries => entries.forEach(({ target: film, isIntersecting }) => {
    if (!isIntersecting) { film.innerHTML = ''; return; }
    if (film.firstChild) return;
    film.innerHTML = `<iframe src="${VIMEO}/video/${film.dataset.vimeo}?background=1&autoplay=1&loop=1&muted=1&playsinline=1" allow="autoplay" tabindex="-1" aria-hidden="true"></iframe>`;
    const frame = film.firstChild;
    const on = () => frame.classList.add('on');
    frame.addEventListener('load', () => {
      frame.contentWindow?.postMessage('{"method":"addEventListener","value":"playProgress"}', VIMEO);
    });
    frame.reveal = on;
  }), { rootMargin: '25% 0px' });
  films.forEach(f => observer.observe(f));
  const onMessage = e => {
    if (e.origin !== VIMEO || !String(e.data).includes('layProgress')) return;
    for (const frame of view.querySelectorAll('iframe')) if (frame.contentWindow === e.source) frame.reveal();
  };
  addEventListener('message', onMessage);
  return () => { stopLoops(); stopWebs(); observer.disconnect(); removeEventListener('message', onMessage); };
}

// Full width of the Squarespace section, and the landing page fills what is left below the menu.
export function fit(host) {
  const section = host.closest('section');
  if (!section) return;
  const apply = () => {
    host.style.marginLeft = '0px';
    const box = section.getBoundingClientRect();
    host.style.width = `${section.clientWidth}px`;
    host.style.marginLeft = `${box.left - host.getBoundingClientRect().left}px`;
    host.style.setProperty('--above', `${Math.round(host.getBoundingClientRect().y + scrollY)}px`);
  };
  apply();
  new ResizeObserver(() => setTimeout(apply)).observe(section);
}

// Squarespace holds the code block at the height it was dragged to. Let it end where our content ends.
// Only our own block, and only when nothing else shares its section.
export function trim(host) {
  const cell = host.closest('.fe-block');
  const engine = host.closest('.fluid-engine');
  if (!cell || !engine || engine.children.length !== 1) return;
  engine.style.gridTemplateRows = 'auto';
  cell.style.gridRow = '1';
}

async function loadSiteCSS() {
  const res = await fetch(new URL(`./site.css${v}`, import.meta.url));
  if (!res.ok) throw new Error(`site.css ${res.status}`);
  return res.text();
}

const loadProjects = async () => (await import(new URL(`./projects.js${v}`, import.meta.url))).sections;

// The plain text in the snippet stays visible unless everything needed is ready.
export async function mount(host, loadCSS = loadSiteCSS, list) {
  let css, first;
  const current = () => pageFor(typeof location === 'undefined' ? '' : location.hash, list);
  try {
    css = await loadCSS();
    list ??= await loadProjects();
    list.forEach(s => pageHTML(list, s.id));
    first = pageHTML(list, current());
  } catch { return false; }
  // Nothing inside can paint outside the container, even if page styles disagree.
  host.style.setProperty('contain', 'layout paint', 'important');
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>${css}</style><div class="view">${first}</div>`;
  let view = root.lastElementChild, stop = playFilms(view), shown = current(), finish = () => {};
  // A mouse click should not leave a keyboard outline behind. Enter (detail 0) keeps it.
  root.addEventListener?.('click', e => { if (e.detail) root.activeElement?.blur(); });
  trim(host);
  fit(host);
  if (typeof location !== 'undefined') addEventListener('hashchange', () => {
    if (current() === shown) return;
    finish();
    const old = view, stopOld = stop;
    shown = current();
    old.insertAdjacentHTML('afterend', `<div class="view arriving">${pageHTML(list, shown)}</div>`);
    view = old.nextElementSibling;
    stop = playFilms(view);
    old.className = 'view leaving';
    old.inert = true;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    finish = () => { clearTimeout(timer); stopOld(); old.remove(); view.classList.remove('arriving'); finish = () => {}; };
    const timer = setTimeout(() => finish(), still ? 0 : FADE);
    scrollTo(0, 0);
    view.querySelector('h1')?.focus({ preventScroll: true });
  });
  return true;
}

if (typeof document !== 'undefined') {
  const host = document.getElementById('s353-portfolio');
  if (host && !host.dataset.mounted) {
    host.dataset.mounted = '1';
    // Own family name, so the navigation's EB Garamond is never replaced.
    document.fonts.add(new FontFace('S353 Garamond', 'url(https://fonts.gstatic.com/s/ebgaramond/v33/SlGFmQSNjdsmc35JDF1K5GRwUjcdlttVFm-rI7e8QL99U6i1hGFJRvw.woff2)', { style: 'italic', display: 'swap' }));
    mount(host);
  }
}
