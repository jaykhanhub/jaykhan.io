import { HELLO, DOT, PEN } from './hello.js';
import { screen } from './screen.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const keep = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { return null; } };
let booting = true;

/* ---------- pages ---------- */
const views = Object.fromEntries($$('.view').map((v) => [v.dataset.view, v]));
const byHash = root.dataset.routes === 'hash';
const here = () => {
  const n = (byHash ? location.hash.slice(1) : location.pathname.replace(/index\.html$/, '').replace(/^\/|\/$/g, '')).toLowerCase() || 'home', name = views[n] ? n : 'home', path = name === 'home' ? '/' : `/${name}/`;
  if (!byHash && location.pathname !== path) history.replaceState(null, '', path + (views[n] ? location.search + location.hash : '')); // typed with a capital letter: still the right page. An address we do not have goes home
  return name;
};
let current = null;
function show(name) {
  if (name === current) return;
  const first = current === null; current = name; if (name !== 'home') mac.enter(); // Back or Forward on the start screen: it goes, the project page comes
  for (const [n, v] of Object.entries(views)) v.hidden = n !== name;
  const v = views[name];
  document.title = v.dataset.title;
  closeBox(); film.stop(true);
  if (!first) scrollTo(0, 0); // on a reload the browser itself goes back to where the visitor was
  // Replay the arrival, the way a fresh page does.
  $$('.bit', v).forEach((b) => b.classList.remove('seen', 'done'));
  $$('.in,.job', v).forEach((b) => { b.style.animationName = 'none'; b.offsetWidth; b.style.animationName = ''; });
  if (name === 'home') { mac.home(); timeline.measure(true); if (!booting) countUp(); }
  mac.watch();
  look();
  if (!booting) v.focus({ preventScroll: true }); // a keyboard or screen reader starts at the top of the new page
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[data-go]');
  if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault(); if (going()) return addEventListener('popstate', () => a.click(), { once: true }); // a picture was closed a blink ago
  const to = a.dataset.go;
  if (to === current) return scrollTo(0, 0);
  if (byHash) location.hash = to; else history.pushState(null, '', to === 'home' ? '/' : `/${to}/`);
  show(to);
});
// An open picture is a step of its own, so Back closes it and stays on the page. Closed any other way its step goes too, but a moment later, and who quickly opens the next one keeps it. Only ever one step back at a time: a busy phone takes a while for it, and a second one would leave the site.
let leave = 0, went = -1e9;
const going = () => performance.now() - went < 5000; // our own step back is on its way: the browser says so with popstate
const stepIn = () => { clearTimeout(leave); if (going() || history.state?.box) return; try { history.pushState({ box: true }, ''); } catch { /* a browser may refuse after many in a row: the X still closes it */ } };
const stepOut = () => { clearTimeout(leave); if (going()) return; leave = setTimeout(() => { if (box || !history.state?.box) return; went = performance.now(); history.back(); }, 80); };
addEventListener('popstate', () => {
  const own = going(), step = !!history.state?.box; went = -1e9;
  if (step && !box) return stepOut(); // Forward after a picture was closed: its step is empty, so off it again, or the next Back would do nothing
  if (!step && box && own) stepIn(); else if (!step) closeBox(); // own: the next picture was opened while the step of the last one was going
  show(here());
});
addEventListener('hashchange', () => byHash && show(here()));
// Tabbing brings the whole item into view. Chrome does this by itself; Firefox and Safari can leave most of a tall picture off screen.
addEventListener('keyup', (e) => { const a = document.activeElement; if (e.key === 'Tab' && a.matches('.view :is(a,button)')) a.scrollIntoView({ block: 'nearest' }); });

/* ---------- top left: coordinates and time ---------- */
const GMT = $('#gmt'), COORD = $$('[data-deg]');
const offset = () => { const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Los_Angeles', timeZoneName: 'longOffset' }).formatToParts(new Date()).find((x) => x.type === 'timeZoneName')?.value ?? 'GMT-08:00'; const h = parseInt(p.slice(3), 10) || 0; GMT.textContent = `GMT${h < 0 ? '-' : '+'}${Math.abs(h)}`; };
offset(); setInterval(offset, 18e5);
const deg = (el, v) => { const w = String(Math.floor(+el.dataset.deg)).length, [a, b] = v.toFixed(4).split('.'); el.textContent = `${a.padStart(w, '0')}.${b}`; };
function countUp() {
  if (still()) return COORD.forEach((el) => deg(el, +el.dataset.deg));
  const t0 = performance.now();
  const step = (now) => { const p = Math.min(1, (now - t0) / 900), e = p === 1 ? 1 : 1 - 2 ** (-10 * p); COORD.forEach((el) => deg(el, el.dataset.deg * e)); if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

/* ---------- the Macintosh: the start screen, then the switch between day and night ---------- */
const mac = (() => {
  const box = $('.mac'), key = $('.mac-key'), label = $('.sr', key), tube = $('.tube'), can = $('canvas', tube), gate = $('.gate');
  const state = { ink: 1, mix: 1, night: 'night' in root.dataset ? 1 : 0, time: 34 }, moving = new Map(); // what the screen shows, and which of these numbers are on their way somewhere
  let live = null, raf = 0, last = 0, drawn = 0, seen = true, w = 0, h = 0, zoom = 1, waiting = false, came = -1e9, dark = state.night === 1, turn = null, free = null;
  const smooth = (p) => p * p * (3 - 2 * p), on = () => live && seen && w && !document.hidden && current === 'home' && (moving.size || !box.classList.contains('wallpapers'));
  const show = () => { if (!live || !w) return; live.size(w, h, zoom); live.set(state); live.draw(); };
  function tick(now) {
    raf = 0; if (!on()) { last = 0; return; }
    const dt = last ? Math.min(now - last, 80) : 16; last = now; state.time += dt / 1000;
    for (const [k, m] of moving) { m.at += dt; const p = clamp((m.at - m.wait) / m.ms); state[k] = m.from + (m.to - m.from) * (m.even ? p : smooth(p)); if (p === 1) moving.delete(k); }
    if (moving.size || now - drawn > 30) { drawn = now; show(); } // 30 pictures a second are plenty for water and fog, and save battery
    if (moving.size || (state.mix && !still())) raf = requestAnimationFrame(tick); else last = 0;
  }
  const watch = () => { if (on()) raf ||= requestAnimationFrame(tick); };
  const go = (k, to, ms, { wait = 0, even = false } = {}) => { if (still() || !live) { state[k] = to; moving.delete(k); return show(); } moving.set(k, { from: state[k], to, ms, wait, even, at: 0 }); watch(); };
  new ResizeObserver(([e]) => { w = e.contentRect.width; h = e.contentRect.height; if (waiting) place(); show(); }).observe(tube);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; watch(); }).observe(box);
  document.addEventListener('visibilitychange', watch);
  // A phone can take the graphics memory back from a tab in the background. Until it gives it again the tube would be black, or white with the mark of a broken picture: so the still picture of the bay stands in.
  for (const [event, gone] of [['webglcontextlost', true], ['webglcontextrestored', false]]) can.addEventListener(event, () => { box.classList.toggle('still', gone); watch(); });

  /* ----- day and night ----- */
  const round = document.startViewTransition && !/Firefox\//.test(navigator.userAgent); // the circle needs the browser's own picture of the page. Firefox 162 has that, but leaves it empty in some frames: there the look changes at once
  const layers = CSS.supports('font', '-apple-system-body'); // only Safari: there the blur and the links at the bottom lie over the browser's picture as parts of their own, see site.css
  const has = { day: false, night: false };
  /** Shows the machine that belongs to the look, or the other one as long as that picture is still loading: the machine is never gone. */
  const face = () => {
    const [a, b] = dark ? ['night', 'day'] : ['day', 'night'], late = !booting && !box.classList.contains('on') && (has.day || has.night); box.dataset.face = has[a] || !has[b] ? a : b; box.classList.toggle('on', has.day || has.night);
    if (late) { box.style.animationName = 'none'; box.offsetWidth; box.style.animationName = ''; } // a slow connection, the page is open already: the machine arrives now instead of popping up. Only once: what its screen shows can come later still, and must not take the machine away again
  };
  /** iPhone: behind its address bar Safari paints the colour of whatever is fixed at the lower edge, and looks at it again only when something fixed comes or goes. After a switch to dark it stayed white there. So a strip of our own lies at that edge (site.css, .edge), and each new look brings a new one. */
  const edge = () => { const e = $('.edge'); e.replaceWith(e.cloneNode()); };
  const say = () => { key.setAttribute('aria-pressed', dark); label.textContent = key.title = dark ? 'Switch to light mode' : 'Switch to dark mode'; };
  function put(want) {
    dark = want; if (want) root.dataset.night = ''; else delete root.dataset.night; // our own name: some hosts set data-theme themselves
    $('meta[name=theme-color]').content = want ? '#191817' : '#faf5f5'; keep('jk-night', want ? '1' : null); face(); say(); edge();
  }
  /** Until everything has arrived, the machine on its way from the start screen included. A browser's picture of a page on the move would show things twice. */
  const settled = () => Promise.allSettled(document.getAnimations().filter((a) => a.id === 'glide' || a.animationName === 'arrive').map((a) => a.finished));
  async function flip() {
    if (turn) return turn(); // clicked again on the way: the circle goes back
    const want = !dark, night = (v) => go('night', v ? 1 : 0, 900); let circles = [], back = false;
    turn = () => { back = !back; night(back !== want); circles.forEach((c) => c.reverse()); };
    await Promise.race([Promise.all([pictures(want), settled()]), new Promise((r) => setTimeout(r, 1500))]); // the other picture is there before anything moves
    const r = tube.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    if (back) { turn = null; return; }
    if (!round || still() || document.hidden || current !== 'home') { turn = null; put(want); return night(want); }
    const grow = (part, shape) => root.animate({ clipPath: [0.1, far].map(shape) }, { duration: 620, easing: 'cubic-bezier(.45,0,.2,1)', fill: 'both', pseudoElement: `::view-transition-${part}` }), foot = y - $('.foot').getBoundingClientRect().top;
    root.style.setProperty('--cut', `${Math.max(0, box.getBoundingClientRect().bottom - $('.mist').getBoundingClientRect().top)}px`);
    const t = document.startViewTransition(() => { put(want); night(want); });
    const end = () => { if (back && dark === want) put(!want); turn = null; }; // gone back: the old look is put on again under the old picture, before that picture goes
    t.ready.then(() => { if (back) { put(!want); turn = null; return t.skipTransition(); } circles = [grow('new(root)', (r) => `circle(${r}px at ${x}px ${y}px)`)];
      if (layers) circles.push(grow('new(foot)', (r) => `circle(${r}px at ${x}px ${foot}px)`), grow('old(foot)', (r) => `path(evenodd,"M-9999 -9999H9999V9999H-9999ZM${x - r} ${foot}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z")`)); // the links: the new ones inside the circle, the old ones only outside it
      circles[0].onfinish = end; if (turn) turn.finish = () => circles.forEach((c) => c.finish()); }, end);
    t.finished.then(end, end).then(() => requestAnimationFrame(edge)); // while the circle runs Safari sees its own picture of the page there, not the strip
  }

  /* ----- the start screen: the same machine, moved to the middle and enlarged ----- */
  function place() {
    box.style.transform = ''; const r = box.getBoundingClientRect(), W = innerWidth, H = innerHeight; zoom = Math.min((H * 0.72) / r.height, (W * (W > 620 ? 0.94 : 1)) / r.width);
    if (enabled && revealed) player?.(true, zoom);
    box.style.transform = `translate(${(W / 2 - r.left - r.width / 2).toFixed(1)}px,${(H * 0.47 - r.top - r.height / 2).toFixed(1)}px) scale(${zoom.toFixed(4)})`;
  }
  // The original pen strokes sit between the moving picture and the glass.
  // Keeping them independent means handwriting works on the still fallback too.
  function writeHello() {
    const svg = (name, attrs) => {
      const el = document.createElementNS('http://www.w3.org/2000/svg', name);
      for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
      return el;
    };
    const greeting = svg('svg', {class:'greeting', viewBox:'25 0 512 342', fill:'none'});
    const strokes = HELLO.map(d => svg('path', {d, stroke:'white', 'stroke-width':PEN, 'stroke-linecap':'round', 'stroke-linejoin':'round'}));
    const dot = svg('circle', {cx:DOT[0], cy:DOT[1], r:DOT[2], fill:'white'});
    greeting.append(...strokes,dot);
    tube.insertBefore(greeting, $('.glass', tube));
    if (still()) return;
    const lengths = strokes.map(path => path.getTotalLength());
    const pace = 1850 / lengths.reduce((sum,l) => sum+l,0);
    let delay = 420;
    strokes.forEach((path,i) => {
      const l = lengths[i], duration = l*pace;
      path.style.strokeDasharray = l+' '+(l+PEN*2);
      path.animate([{strokeDashoffset:l+PEN+'px'}, {strokeDashoffset:'0px'}], {delay,duration,fill:'backwards'});
      delay += duration;
    });
    dot.animate([{opacity:0},{opacity:1}], {delay,duration:60,fill:'backwards'});
  }
  function wait() {
    waiting = true; root.classList.add('gated'); gate.hidden = false;
    place(); writeHello(); free = scrolls();
  }
  function enter() {
    if (!waiting) return; waiting = false; came = performance.now(); try { sessionStorage.setItem('jk-in', '1'); } catch { /* private window: it shows again next time */ }
    const from = box.style.transform; box.style.transform = ''; box.style.animationName = 'none'; gate.hidden = true; root.classList.remove('gated'); root.classList.add('entering'); setTimeout(() => root.classList.remove('entering'), 2000);
    const greeting = $('.greeting', tube);
    const clearGreeting = () => greeting.remove();
    if (still()) clearGreeting();
    else greeting.animate([{opacity:1},{opacity:0}],{duration:340,easing:'ease-out',fill:'forwards'}).finished.then(clearGreeting, clearGreeting);
    const home = () => { zoom = 1; if (enabled) player?.(true, zoom); show(); };
    if (still()) home(); else box.animate([{ transform: from }, { transform: 'none' }], { id: 'glide', duration: 950, easing: 'cubic-bezier(.32,0,.12,1)' }).finished.then(home, home);
    begin(); setTimeout(free, current !== 'home' ? 0 : still() ? 300 : 950);
  }
  document.addEventListener('click', (e) => { if (waiting && !e.button) enter(); }); // the whole start screen reacts, so nobody has to aim
  addEventListener('keydown', (e) => { if (waiting && /^(Enter| |Escape|ArrowDown|PageDown)$/.test(e.key)) { e.preventDefault(); enter(); } });
  /** Scrolling opens the page too: a turn of the wheel or a swipe. The rest of that movement is swallowed until the machine has arrived, or the page would run away under it. Gives back a function that ends it. */
  function scrolls() {
    let sum = 0, from = null; const born = performance.now(), firm = { passive: false };
    const wheel = (e) => { if (e.ctrlKey) return; e.preventDefault(); if (performance.now() - born > 400 && (sum += Math.abs(e.deltaY)) > 12) enter(); }; // the first moments do not count: that can still be the scrolling of the page before
    const start = (e) => { from = e.touches.length === 1 ? e.touches[0].clientY : null; };
    const move = (e) => { if (from === null) return; const way = Math.abs(e.touches[0].clientY - from); if (way > 10 && e.cancelable) e.preventDefault(); if (way > 30) enter(); }; // two fingers zoom, a tremble is still a tap
    addEventListener('wheel', wheel, firm); addEventListener('touchstart', start, { passive: true }); addEventListener('touchmove', move, firm);
    return () => { removeEventListener('wheel', wheel, firm); removeEventListener('touchstart', start); removeEventListener('touchmove', move, firm); };
  }
  addEventListener('resize', () => { if (waiting) place(); });
  key.addEventListener('click', () => { if (!waiting) flip(); });
  // A separate switch, so clicking the computer always controls day/night.
  // Start on Venom once per page, preserving the visitor's choice on project trips.
  const gallery = $('.wallpaper-key');
  let player, loading, enabled, revealed = false;
  function wallpapers(next) {
    enabled = next;
    gallery.setAttribute('aria-pressed', String(enabled));
    gallery.title = enabled ? 'Show the bridge' : 'Turn on wallpaper mode';
    if (!enabled) {
      gallery.removeAttribute('aria-busy');
      box.classList.remove('wallpapers');
      player?.(false);
      show(); watch();
      return;
    }
    gallery.setAttribute('aria-busy','true');
    if (player) return player(true, zoom);
    if (loading) return;
    // The entry script and lazy renderer use the same build version.
    const version = new URL(import.meta.url).searchParams.get('v');
    loading = import('./wallpapers.js' + (version ? '?v=' + encodeURIComponent(version) : '')).then(({wallpaperPlayer}) => {
      player = wallpaperPlayer(tube, () => {
        if (!enabled) return;
        gallery.removeAttribute('aria-busy');
        box.classList.add('wallpapers');
      }, () => wallpapers(false));
      if (enabled && revealed) player(true, zoom);
    }).catch(() => { loading = null; wallpapers(false); });
  }
  gallery?.addEventListener('click', () => { if (!waiting) wallpapers(!enabled); });
  // While the circle runs the browser shows pictures of the page, and a click lands on nothing. So it is passed on: to the machine, or to whatever is under it once the circle has jumped to its end.
  addEventListener('click', (e) => {
    if (performance.now() - came < 500) { e.stopPropagation(); return e.preventDefault(); } // the second half of a double click on the start screen: nobody meant to switch, or to open what stands there now
    if (!turn || e.target !== root || !e.isTrusted) return; const { clientX: x, clientY: y } = e, r = key.getBoundingClientRect(), all = box.getBoundingClientRect(), on = (q) => x >= q.left && x <= q.right && y >= q.top && y <= q.bottom;
    if (on(r) || (on(all) && y > r.bottom)) return turn(); // the computer, or the keyboard and mouse in front of it
    turn.finish?.(); requestAnimationFrame(() => requestAnimationFrame(() => document.elementFromPoint(x, y)?.closest('a,button')?.click()));
  }, true);
  face(); say();

  /* ----- pictures ----- */
  const pictures = (night) => { const i = $(night ? '.night img' : '.day img', box); i.loading = 'eager'; return i.decode().then(() => { has[night ? 'night' : 'day'] = true; face(); }, () => {}); };
  const get = (src) => { const i = new Image(); i.src = src; return i.decode().then(() => i, () => null); };
  return {
    watch, wait, enter,
    home() { if (enabled === undefined && gallery) wallpapers(true); },
    reveal() { revealed = true; if (enabled) player?.(true, zoom); },
    /** Loads what the first view needs and switches the screen on. Says whether the machine can be shown. */
    async start() {
      const [paint, bay] = await Promise.all([...box.dataset.screens.split(' ').map(get), pictures(dark)]);
      try { live = paint && bay ? screen(can, paint, bay, box.dataset.lit.split(' ').map(Number)) : null; } catch { live = null; } box.classList.toggle('still', !live); show(); watch();
      // Fetch alongside the machine. A slow renderer never blocks entry indefinitely.
      if (loading) await Promise.race([loading, after(1200)]);
      return $(dark ? '.night img' : '.day img', box).naturalWidth > 0;
    },
    /** The other picture, so that the first switch does not have to wait for it. */
    rest: () => pictures(!dark),
  };
})();

/* ---------- version history: the line follows the scroll and lights each stop ---------- */
const timeline = (() => {
  const track = $('.track'), path = $('.path'), turn = $('.path-turn'), dash = $('.dash'), glow = $('.glow'), line = $('.path-line'), disk = $('.plan svg'), tail = $('.bye-text');
  const S_CURVE = 'M43 0V7.3A39 39 0 0 1 21.71 42.05A39 39 0 0 0 .5 76.75V110', FOLLOW = 0.12;
  let curveLen = 118, curveH = 110, lineH = 0, top = 0, stops = [], at = 0, want = 0, raf = 0;
  const progress = () => { const room = Math.max(0, root.scrollHeight - innerHeight); return room <= 0 ? 1 : clamp(scrollY / room); };
  function shape() {
    const t = track.getBoundingClientRect(), b = tail.getBoundingClientRect();
    track.style.setProperty('--tail', `${(t.bottom - (b.top + b.height / 2)).toFixed(1)}px`);
    let d = S_CURVE, w = 44; curveH = 110;
    if (matchMedia('(max-width: 760px)').matches) { // phones: the disk sits in the middle, so the line turns twice
      const p = disk.getBoundingClientRect(), l = line.getBoundingClientRect(), x = Math.max(60, p.left + p.width / 2 - (l.left + l.width / 2)) + 0.5;
      d = `M${x} 0V15A30 30 0 0 1 ${x - 30} 45H30.5A30 30 0 0 0 .5 75`; w = x + 0.5; curveH = 75;
    }
    turn.setAttribute('viewBox', `0 0 ${w} ${curveH}`); turn.style.width = `${w}px`; turn.style.height = `${curveH}px`;
    dash.setAttribute('d', d); glow.setAttribute('d', d);
  }
  function measure(jump) {
    if (current !== 'home') return;
    shape();
    curveLen = glow.getTotalLength() || 118; lineH = line.offsetHeight; top = path.getBoundingClientRect().top + scrollY;
    stops = $$('.dot', track).map((el) => { const r = el.getBoundingClientRect(); return { el, y: r.top + r.height / 2 + scrollY, on: el.classList.contains('on') }; });
    if (jump) at = progress();
    aim();
  }
  function tick() {
    raf = 0;
    const gap = want - at; at = Math.abs(gap) < 2e-4 ? want : at + gap * FOLLOW;
    const run = at * (curveLen + lineH), c = clamp(run / curveLen), l = lineH ? clamp((run - curveLen) / lineH) : 0;
    path.style.setProperty('--curve', c.toFixed(4)); path.style.setProperty('--run', l.toFixed(4));
    const y = top + curveH * c + lineH * l;
    for (const s of stops) { const on = s.y <= y; if (on !== s.on) { s.on = on; s.el.classList.toggle('on', on); } }
    if (at !== want) raf = requestAnimationFrame(tick);
  }
  const aim = () => { want = progress(); raf ||= requestAnimationFrame(tick); };
  addEventListener('scroll', () => current === 'home' && aim(), { passive: true });
  addEventListener('resize', () => measure());
  track.addEventListener('animationend', (e) => e.animationName.startsWith('arrive') && measure());
  new ResizeObserver(() => measure()).observe(document.body);
  return { measure };
})();

/* ---------- company logos lift under the pointer ---------- */
// The class is "lifted", never "in": "in" starts the arrival, and the logos would vanish and fade back on every hover.
for (const g of $$('.faces')) {
  const f = $$('.face', g);
  const lift = (i) => { g.classList.toggle('lifted', i >= 0); f.forEach((el, j) => { el.style.setProperty('--up', i < 0 ? '0px' : `${(-4 * 0.45 ** Math.abs(j - i)).toFixed(3)}px`); el.style.setProperty('--big', i === j ? 1.05 : 1); el.style.zIndex = i === j ? 2 : 1; }); };
  f.forEach((el, i) => el.addEventListener('pointerenter', () => lift(i)));
  g.addEventListener('pointerleave', () => lift(-1));
}

/* ---------- project pages: sections arrive as they scroll in ---------- */
let looking = 0;
function look() {
  looking ||= requestAnimationFrame(() => {
    looking = 0; if (current === 'home') return;
    const edge = innerHeight * 0.92, end = innerHeight + scrollY >= root.scrollHeight - 2;
    for (const b of $$('.bit:not(.seen)', views[current])) if (end || b.getBoundingClientRect().top < edge) { b.classList.add('seen'); $$('img', b).forEach(late); }
  });
}
/** A picture that is still on its way when its part of the page arrives fades in once it can be painted, instead of popping up. */
const late = (i) => { if (i.complete) return; i.classList.add('late'); painted(i).then(() => i.classList.remove('late')); };
/** When a picture can be painted. Firefox refuses decode() for one it has not begun to load: then its load event counts. */
const painted = (i) => i.decode().catch(() => i.complete || new Promise((r) => { i.onload = i.onerror = r; }));
/** The first picture of every page, the next page first, one after the other, once nothing else is waiting: so a page does not open with an empty frame. Not for visitors who save data. */
async function ahead() {
  if (navigator.connection?.saveData) return; const l = $$('.case'), at = l.findIndex((v) => v.dataset.view === current) + 1;
  for (const v of [...l.slice(at), ...l.slice(0, at)]) { const i = $('.fig img', v); i.loading = 'eager'; await painted(i); }
}
addEventListener('scroll', look, { passive: true }); addEventListener('resize', look);
document.addEventListener('animationend', (e) => e.target.classList?.contains('bit') && e.target.classList.add('done'));

/** Stops the page from scrolling. Its scrollbar goes, but the room of it stays free (site.css, --bar), or everything would jump sideways: 15 points on Windows and on a Mac with a mouse, nothing on a phone or a trackpad. */
function lock() {
  const d = document.createElement('i'); d.style.cssText = 'position:fixed;width:50px;height:50px;overflow:scroll;visibility:hidden'; document.body.append(d);
  root.style.setProperty('--bar', `${root.scrollHeight > innerHeight ? d.offsetWidth - d.clientWidth : 0}px`); d.remove(); root.classList.add('locked');
}

/* ---------- enlarge ---------- */
let box = null, back = null, set = [], idx = 0;
const plates = () => $$('.fig-card,.phone', views[current]).map((p) => p.closest('.fig') || p).filter((p) => $('.open,.grow', p));
function openBox(i, from) {
  set = plates(); idx = i;
  if (!box) {
    back = from; // the button itself: Safari does not focus a button when it is clicked
    box = document.createElement('div'); box.className = 'box'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
    box.innerHTML = '<button class="box-dim" type="button" aria-label="Close" tabindex="-1"></button><div class="box-stage"></div><button class="box-close" type="button" aria-label="Close"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M4 4l8 8M12 4l-8 8"/></svg></button>';
    document.body.append(box); $('.box-dim', box).onclick = $('.box-close', box).onclick = closeBox; $('.box-close', box).focus({ preventScroll: true }); lock();
    stepIn();
  }
  film.exit(); const copy = set[idx].cloneNode(true), big = $('.play', copy); copy.classList.remove('wide'); $('.box-stage', box).replaceChildren(copy);
  box.setAttribute('aria-label', big ? $('video', big).getAttribute('aria-label') : 'Enlarged picture');
  if (big) { copy.classList.add('film'); film.enter(big); } // the film itself moves in, everything else is a copy
}
function closeBox() { if (!box) return; film.exit(); box.remove(); box = null; root.classList.remove('locked'); back?.focus?.({ preventScroll: true }); if (history.state?.box) stepOut(); }
document.addEventListener('click', (e) => { const b = e.target.closest('.open,.grow'); if (!b || box) return; e.stopPropagation(); openBox(plates().indexOf(b.closest('.fig') || b.closest('.phone')), b); });
addEventListener('keydown', (e) => { if (!box) return; if (e.key === 'Escape') closeBox(); if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); const n = idx + (e.key === 'ArrowRight' ? 1 : -1); if (set[n]) openBox(n); } if (e.key === 'Tab') { e.preventDefault(); const l = $$(':is(a,button):not([tabindex="-1"])', box).filter((b) => b.getClientRects().length), n = l.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1); l[(n + l.length) % l.length].focus(); } });

/* ---------- the film: plays with sound under the pointer, and enlarged ---------- */
// One video for both places: it moves into the big view and back while it plays, so it never loads twice and there are never two sounds.
// Browsers allow sound only after a first click, tap or key on the page. Until then it plays silently and offers the sound.
const film = (() => {
  const home = $('.play'), v = $('video', home);
  let seat = home, want = false, ask = false, trying = false, busy = false, turn = 0, raf = 0, end = 0, slow = 0, deaf = 0, shut = null;
  const quiet = () => keep('jk-sound') === '0'; // the visitor turned the sound off, remembered
  const paint = () => {
    const on = want && !v.paused; seat.classList.toggle('on', on); seat.classList.toggle('ask', on && ask); seat.classList.toggle('mute', v.muted);
    $('.snd', seat).setAttribute('aria-label', on && ask ? 'Click for sound' : v.muted ? 'Turn the sound on' : 'Turn the sound off'); $('.go', seat).setAttribute('aria-label', on ? 'Pause' : 'Play');
  };
  const wait = (on) => { clearTimeout(slow); if (on) slow = setTimeout(() => seat.classList.add('wait'), 250); else seat.classList.remove('wait'); }; // says so, but only when loading takes a moment
  const hold = () => { cancelAnimationFrame(raf); clearTimeout(end); };
  const fade = (to, ms, then) => {
    hold(); const from = v.volume, t0 = performance.now(), done = () => { hold(); v.volume = to; then?.(); };
    const step = (now) => { const k = clamp((now - t0) / ms); if (k === 1) return done(); v.volume = clamp(from + (to - from) * k); raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step); end = setTimeout(done, ms + 80); // a timer as well: the sound ends in time even where the browser draws slowly
  };
  async function run(loud = !quiet()) {
    const mine = ++turn; want = busy = true; trying = loud; shut = null; if (loud) ask = false; hold(); wait(true);
    if (!v.src || v.error) v.src = v.dataset.src; // also after a failed download: it is tried again
    if (loud && (v.paused || v.muted)) v.volume = 0.01; // nearly silent, then it rises. Not 0: Safari would say yes to that and stop the film a moment later
    v.muted = !loud;
    const ok = await v.play().then(() => true, () => false);
    if (mine !== turn) return; // the pointer left meanwhile, or a newer try took over
    busy = false; wait(false);
    if (!ok) return loud && !v.error ? hush() : stop(true);
    if (loud) { ask = false; fade(1, 300, () => { trying = false; }); }
    paint();
  }
  const hush = () => { ask = true; run(false); }; // the browser says no to sound: play silently, with the offer
  function stop(now) {
    if (!want && v.paused) return;
    want = busy = false; turn++; wait(false); paint();
    if (now || v.muted) { hold(); v.pause(); } else fade(0, 200, () => v.pause());
  }
  const flip = () => { const on = ask || v.muted; keep('jk-sound', on ? null : '0'); ask = false; if (want) run(on); else { v.muted = !on; paint(); } };
  const press = (e) => { if (e.target.closest('.grow')) return; if (ask || e.target.closest('.snd')) return flip(); if (want && !busy) stop(); else run(); }; // still loading: a second press does not cancel it
  const sit = (to) => { const stand = $('video', to); stand.replaceWith(v); seat.prepend(stand); seat.classList.remove('on', 'ask', 'mute', 'wait'); seat = to; }; // the stand-in keeps the place, with the poster
  v.addEventListener('pause', () => { if (!want || !v.paused) return; if (trying) hush(); else { want = busy = false; turn++; wait(false); paint(); } }); // not our doing: Safari finds the sound only after it said yes, or someone pressed a media key
  home.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch' && performance.now() > deaf) run(); });
  home.addEventListener('pointerleave', (e) => { shut = null; if (e.pointerType !== 'touch' && seat === home) stop(); });
  home.addEventListener('pointermove', (e) => { // back from the big view or another tab with the pointer still on the film: a real move plays it again, a trembling hand does not
    if (!shut || e.pointerType === 'touch' || performance.now() < deaf) return;
    if (shut === true) shut = [e.clientX, e.clientY]; else if (Math.hypot(e.clientX - shut[0], e.clientY - shut[1]) > 12) run();
  });
  v.addEventListener('waiting', () => { if (want) wait(true); }); v.addEventListener('playing', () => wait(false));
  home.addEventListener('click', press);
  new IntersectionObserver(([e]) => { if (!e.isIntersecting && seat === home) stop(true); }).observe(home);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (want) shut = true; stop(true); } });
  v.addEventListener('error', () => { if (v.error) stop(true); }); // the connection broke: no endless "Loading"
  // Safari gives each video its own permission, inside the first click or key. Nothing is loaded for it.
  const wake = (e) => { if (/^(Escape|Shift|Control|Alt|Meta)$/.test(e.key)) return; if (v.src) { v.muted = !v.muted; v.muted = !v.muted; } else v.load(); removeEventListener('click', wake, true); removeEventListener('keydown', wake, true); };
  addEventListener('click', wake, true); addEventListener('keydown', wake, true);
  return {
    stop,
    enter(big) { $('video', big).removeAttribute('src'); $('.hov', big).textContent = 'Click to play'; big.addEventListener('click', press); sit(big); run(); },
    exit() { if (seat === home) return; stop(); sit(home); deaf = performance.now() + 250; shut = true; }, // for a moment the pointer does not count, or closing would start it again
  };
})();

/* ---------- start ---------- */
const t0 = performance.now(), after = (ms, v) => new Promise((r) => setTimeout(r, ms, v));
root.classList.add('booting'); lock(); if (still()) $('.splash svg').pauseAnimations();
const freeze = (on) => Object.values(views).forEach((v) => { v.inert = on; }); // nothing can be focused behind the loader
freeze(true); show(here());
// A reload stays where the visitor was. Browsers do that by themselves, but Firefox gives up when it is busy: so the place is kept here as well.
const place = (v) => { try { return v === undefined ? sessionStorage.getItem('jk-at') : sessionStorage.setItem('jk-at', v); } catch { return null; } }, [spot, down] = (place() ?? '').split(' ');
if (performance.getEntriesByType('navigation')[0]?.type === 'reload' && spot === current && scrollY < 1) scrollTo(0, +down);
addEventListener('pagehide', () => place(`${current} ${Math.round(scrollY)}`));
if (history.state?.box) stepOut(); // reloaded with a picture open: its step goes, so Back is never a dead key
const been = () => { try { return !!sessionStorage.getItem('jk-in'); } catch { return false; } };
/** The page arrives: after the loader, or after the start screen. */
function begin() {
  booting = false; freeze(false); root.classList.remove('locked', 'booting');
  if (current === 'home') { countUp(); timeline.measure(true); } look();
}
const first = current === 'home' && !been(), fonts = Promise.race([Promise.all([document.fonts.load('400 16px Geist'), document.fonts.load('500 16px Geist'), document.fonts.load('500 12px "DM Mono"')]), after(1500)]); // a font that hangs does not hold up the page: the words stand there in the system's own font until it comes
Promise.race([Promise.all([current === 'home' ? mac.start() : false, fonts]).then(([ok]) => ok), after(6000, false)]).then(async (ok) => { // slow connection: after six seconds the page opens as it is, without the start screen
  await after(Math.max(0, 620 - (performance.now() - t0)));
  $('.splash').classList.add('off'); if (first && ok && current === 'home') mac.wait(); else begin(); mac.reveal();
  after(280).then(() => $('.splash').remove()); if (current !== 'home') await mac.start(); mac.rest().then(ahead);
});
