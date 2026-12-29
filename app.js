/* Arslan Khan portfolio: menu, day and night, and the small demo beside each project.
   Works even when the film cannot run (film.js). */
const $ = (id) => document.getElementById(id);
const root = document.documentElement;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const make = (tag, attrs = {}, parent = null) => {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
  if (parent) parent.appendChild(el);
  return el;
};

/* ---------- Menu + current section ---------- */
const menuBtn = $('menu-btn');
const navLinks = $('nav-links');
function setMenu(open) {
  navLinks.classList.toggle('open', open);
  menuBtn.setAttribute('aria-expanded', String(open));
  menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}
menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && navLinks.classList.contains('open')) { setMenu(false); menuBtn.focus(); } });
document.addEventListener('click', (e) => { if (!e.target.closest('.nav-in')) setMenu(false); });
const links = [...navLinks.querySelectorAll('a[href^="#"]')];
links.forEach((a) => a.addEventListener('click', () => setMenu(false)));
/* a link to a chapter lands on its finished shot, not on the empty road before it */
const chapters = { '#home': 0, '#projects': 1.95, '#proof': 7.34, '#about': 7.94, '#contact': 9.9 };
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || !(a.hash in chapters) || !film.scrollFor) return;
  e.preventDefault();
  window.scrollTo({ top: chapters[a.hash] ? film.scrollFor(chapters[a.hash]) : 0, behavior: 'instant' });
  history.replaceState(null, '', a.hash);
});
addEventListener('load', () => { if (location.hash in chapters && film.scrollFor) window.scrollTo({ top: film.scrollFor(chapters[location.hash]), behavior: 'instant' }); });
/* the header gets a shade behind it only while a sheet of text passes underneath */
const under = new Set();
const underSpy = new IntersectionObserver((entries) => {
  entries.forEach((e) => { if (e.isIntersecting) under.add(e.target); else under.delete(e.target); });
  root.classList.toggle('over', under.size > 0);
}, { rootMargin: '0px 0px -92% 0px' });
document.querySelectorAll('.card, .dial, .ledger, .letter, .credits > *:not(.roll), .title :is(h2, h3, .lead)').forEach((el) => underSpy.observe(el));
/* scenes overlap while one cuts into the next, so the later one wins */
const here = '-20% 0px -79% 0px';
const inView = new Set();
const spy = new IntersectionObserver((entries) => {
  entries.forEach((e) => { if (e.isIntersecting) inView.add(e.target.id); else inView.delete(e.target.id); });
  const now = links.filter((l) => inView.has(l.hash.slice(1))).pop();
  links.forEach((l) => { if (l === now) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current'); });
}, { rootMargin: here });
links.forEach((a) => { const s = document.querySelector(a.hash); if (s) spy.observe(s); });

/* ---------- One button in the header that turns into what you need where you are ---------- */
const tool = $('tool');
const email = ['Copy email', 'mailto:arslantechno05@gmail.com'];
const tools = [
  ['#home', ...email],
  ['#mindstage', 'Open MindStage', 'https://mindstage-ai.vercel.app'],
  ['#biomantra', 'Open Bio Mantra', 'https://biomantra.vercel.app'],
  ['#yatra', 'Open Yatranama', 'https://yatra-ai-xi.vercel.app'],
  ['#proof', 'CodeChef profile', 'https://www.codechef.com/users/arslanml_dev'],
  ['#about', ...email],
  ['#skills', ...email],
  ['#contact', ...email],
].map(([where, text, href]) => ({ el: document.querySelector(where), text, href }));
const toolSpy = new IntersectionObserver((entries) => entries.forEach((e) => {
  if (!e.isIntersecting) return;
  const t = tools.find((k) => k.el === e.target);
  tool.textContent = t.text;
  tool.href = t.href;
}), { rootMargin: here });
tools.forEach((t) => toolSpy.observe(t.el));
tool.addEventListener('click', (e) => { if (tool.href.startsWith('mailto:')) { e.preventDefault(); $('copy-email').click(); } });

/* ---------- Night or day ---------- */
const flightBtn = $('flight');
const themeColour = document.querySelector('meta[name=theme-color]');
function showFlight() {
  const day = root.classList.contains('day');
  flightBtn.setAttribute('aria-checked', String(day)); /* both names stay visible, the current one is lit */
  themeColour.content = day ? '#e9e6df' : '#07080c';
}
flightBtn.addEventListener('click', () => {
  const day = root.classList.toggle('day');
  root.classList.toggle('night', !day);
  try { localStorage.setItem('flight', day ? 'day' : 'night'); } catch { /* not remembered, still switched */ }
  showFlight();
});
showFlight();

/* ---------- MindStage: answers come from the notes, or not at all ---------- */
const doubts = {
  blue: 'Air scatters blue light far more than red, so blue reaches your eyes from the whole sky. It says so in my notes.',
  red: 'Evening light crosses much more air. The blue is gone by the time it reaches you, and red is left. That is in my notes too.',
  hire: 'Yes, and it is in my notes. Three AI products live. More than 600 automated tests keeping them honest. An air forecast with 26% lower error than the simple guess. He is in third year. Imagine him with your team.',
};
const asks = document.querySelectorAll('[data-ask]');
asks.forEach((b) => {
  b.setAttribute('aria-pressed', 'false');
  b.addEventListener('click', () => {
    asks.forEach((k) => k.setAttribute('aria-pressed', String(k === b)));
    $('answer').textContent = doubts[b.dataset.ask];
  });
});

/* ---------- Bio Mantra: PM2.5 bands from the CPCB scale ---------- */
const bands = [
  [30, 'Good', 'Clear air, and the whole city in view.'],
  [60, 'Satisfactory', 'Fine for almost everyone.'],
  [90, 'Moderate', 'People with asthma may feel it.'],
  [120, 'Poor', 'Take the long run another day.'],
  [250, 'Very Poor', 'Better to stay in than go out.'],
  [Infinity, 'Severe', 'You can barely see the city.'],
];
const pm = $('pm');
function showAir() {
  const v = Number(pm.value);
  const [, name, tip] = bands.find(([max]) => v <= max);
  const b = document.createElement('b');
  b.textContent = `${v} µg/m³, ${name}.`;
  $('pm-out').replaceChildren(b, ` ${tip}`);
  film.haze = clamp((v - 25) / 290, 0, 1) ** 0.85; /* the scene behind takes the same air */
}
pm.addEventListener('input', showAir);
showAir();

/* ---------- Yatra: try every order of the stops, keep the shortest ---------- */
const places = [
  { name: 'Charbagh', x: 150, y: 340, on: true, start: true },
  { name: 'Bara Imambara', x: 84, y: 84, on: true },
  { name: 'Residency', x: 196, y: 186, on: false },
  { name: 'Hazratganj', x: 312, y: 262, on: true },
  { name: 'Ambedkar Park', x: 540, y: 120, on: true },
  { name: 'Dilkusha Kothi', x: 480, y: 340, on: false },
];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function shortest(start, rest) {
  let best = { len: Infinity, order: [] }; let tried = 0;
  (function walk(path, left, len) {
    if (!left.length) { tried += 1; if (len < best.len) best = { len, order: path }; return; }
    left.forEach((p, i) => walk([...path, p], left.filter((_, j) => j !== i), len + dist(path[path.length - 1], p)));
  }([start], rest, 0));
  return { ...best, tried };
}
places.forEach((p) => {
  const g = make('g', p.start ? { class: 'pin home' } : { class: 'pin', role: 'button', tabindex: '0', 'aria-label': p.name }, $('pins'));
  make('circle', { cx: p.x, cy: p.y, r: 42, fill: 'transparent' }, g);
  make('circle', { class: 'spot', cx: p.x, cy: p.y, r: 15 }, g);
  p.num = make('text', { class: 'num', x: p.x, y: p.y + 6 }, g);
  const label = make('text', { x: p.x < 100 ? 48 : p.x, y: p.y + (p.x < 100 ? -28 : 46), 'text-anchor': p.x < 100 ? 'start' : 'middle' }, g);
  label.textContent = p.name;
  p.el = g;
  if (p.start) return;
  const toggle = () => { p.on = !p.on; planTrip(); };
  g.addEventListener('click', toggle);
  g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
});
let trip = 0;
function planTrip() {
  const chosen = places.filter((p) => p.on && !p.start);
  const { order, tried } = shortest(places[0], chosen);
  places.forEach((p) => {
    const i = order.indexOf(p);
    p.el.classList.toggle('on', i >= 0);
    if (!p.start) p.el.setAttribute('aria-pressed', String(i >= 0));
    p.num.textContent = i >= 0 ? i + 1 : '';
  });
  $('route').setAttribute('d', `M${order.map((p) => `${p.x} ${p.y}`).join('L')}`);
  $('map-out').textContent = !chosen.length ? 'Tap a place to start the trip.'
    : `${order.map((p) => p.name).join(', ')}. I tried ${tried === 1 ? 'the only order' : `all ${tried} orders`} and kept the shortest.`;
  travel();
}
/* the line draws itself behind a small moving light */
function travel() {
  trip += 1;
  const me = trip;
  const route = $('route');
  const total = route.getTotalLength();
  const put = (d) => {
    const p = route.getPointAtLength(d);
    $('traveller').setAttribute('cx', p.x); $('traveller').setAttribute('cy', p.y);
    route.setAttribute('stroke-dasharray', `${d} ${total + 10}`);
  };
  if (reduceMotion || !total) { put(total); return; }
  const t0 = performance.now();
  requestAnimationFrame(function step(now) {
    if (me !== trip) return;
    const t = clamp((now - t0) / (900 + total * 2.4), 0, 1);
    put(total * (1 - (1 - t) ** 2.2));
    if (t < 1) requestAnimationFrame(step);
  });
}
planTrip();

/* ---------- The end credits roll on their own while nobody touches the page ---------- */
(function credits() {
  const box = $('credits'); const pause = $('roll-pause'); const bar = $('roll');
  if (reduceMotion || !root.classList.contains('film')) { bar.hidden = true; return; }
  let stopped = false; let touched = performance.now(); let y = 0; let last = 0; let running = false;
  const wait = () => { touched = performance.now(); running = false; };
  ['wheel', 'touchstart', 'touchmove', 'pointerdown', 'keydown'].forEach((e) => addEventListener(e, wait, { passive: true }));
  pause.addEventListener('click', () => { stopped = !stopped; pause.textContent = stopped ? 'Roll credits' : 'Pause credits'; touched = stopped ? Infinity : 0; });
  new IntersectionObserver(([e]) => {
    bar.classList.toggle('on', e.isIntersecting);
    if (e.isIntersecting) { wait(); last = 0; requestAnimationFrame(step); } else last = -1;
  }, { rootMargin: '-45% 0px -45% 0px' }).observe(box);
  function step(now) {
    if (last < 0) return;
    const gap = Math.min(now - (last || now), 120); last = now;
    const busy = stopped || document.hidden || now - touched < 1600 || navLinks.classList.contains('open') || String(getSelection()) || (bar.contains(document.activeElement) === false && box.contains(document.activeElement));
    if (busy) running = false;
    else {
      if (!running || Math.abs(scrollY - y) > 4) { running = true; y = scrollY; } /* a link or the scrollbar moved the page: carry on from there */
      y += (gap * innerHeight) / 13000; /* one screen every 13 seconds, about the pace of a cinema */
      scrollTo({ top: y, behavior: 'instant' });
    }
    requestAnimationFrame(step);
  }
}());

/* ---------- Copy email + footer year ---------- */
let toastTimer;
function say(text) {
  $('toast').textContent = text;
  $('toast').classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('on'), 3200);
}
$('copy-email').addEventListener('click', async (e) => {
  const mail = e.currentTarget.dataset.email;
  try { await navigator.clipboard.writeText(mail); say('Email copied.'); } catch { say(mail); }
});
$('year').textContent = new Date().getFullYear();
