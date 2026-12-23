/* Arslan Khan portfolio: small, dependency-free interactions. */
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (id) => document.getElementById(id);
const SVG = 'http://www.w3.org/2000/svg';
const make = (tag, attrs = {}, parent = null) => {
  const el = document.createElementNS(SVG, tag);
  Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
  if (parent) parent.appendChild(el);
  return el;
};
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------- The flying train ----------
   A curve is sampled into points once. Each carriage then sits on two of those points
   (front and back wheels), so the train bends with the track. The track only exists
   near the train: it lays itself in front and disappears behind. */
class Train {
  constructor(layers, carCount, scale) {
    this.scale = scale;
    this.gap = 138 * scale;
    this.count = carCount + 1;
    this.length = this.gap * this.count;
    this.layers = layers.map((svg) => {
      svg.textContent = '';
      const g = make('g', {}, svg);
      const ties = make('path', { class: 'ties', 'stroke-width': 15 * scale }, g);
      const rail = make('path', { class: 'rail' }, g);
      const puffs = Array.from({ length: 6 }, () => make('circle', { class: 'puff' }, g));
      const train = make('g', { class: 'train' }, g);
      const cars = [];
      for (let i = this.count - 1; i >= 0; i -= 1) {
        cars[i] = make('use', { href: i === 0 ? '#engine' : i % 2 ? '#car-a' : '#car-b' }, train);
      }
      train.addEventListener('click', () => { this.hop = 1; });
      return { ties, rail, puffs, cars };
    });
    this.hop = 0;
  }

  setPath(d) {
    const p = make('path', { d });
    this.total = p.getTotalLength();
    this.n = 260;
    this.pts = Array.from({ length: this.n + 1 }, (_, i) => p.getPointAtLength((i / this.n) * this.total));
  }

  at(s) {
    const f = clamp(s / this.total, 0, 1) * this.n;
    const i = Math.min(this.n - 1, Math.floor(f));
    const a = this.pts[i]; const b = this.pts[i + 1]; const t = f - i;
    return [a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t];
  }

  /* s = distance of the engine along the curve, time in ms drives the smoke */
  place(s, time) {
    const k = this.scale;
    if (this.hop > 0) this.hop = Math.max(0, this.hop - 0.02);
    const tail = Math.max(0, s - this.length - 40 * k);
    const head = Math.min(this.total, s + 210 * k);
    let d = '';
    for (let q = tail, first = true; ; q += 14) {
      const [x, y] = this.at(Math.min(q, head));
      d += `${first ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
      first = false;
      if (q >= head) break;
    }
    const places = Array.from({ length: this.count }, (_, i) => {
      const c = s - i * this.gap;
      const half = 36 * k;
      const [x1, y1] = this.at(c - half); const [x2, y2] = this.at(c + half);
      const angle = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
      const lift = this.hop > 0 ? Math.sin(clamp(this.hop * 1.8 - i * 0.12, 0, 1) * Math.PI) * 26 * k : 0;
      const shown = c > half && c < this.total - half;
      return shown ? `translate(${((x1 + x2) / 2).toFixed(1)} ${((y1 + y2) / 2 - lift).toFixed(1)}) rotate(${angle.toFixed(1)}) scale(${k})` : null;
    });
    this.layers.forEach((l) => {
      l.ties.setAttribute('d', d);
      l.ties.setAttribute('stroke-dashoffset', tail.toFixed(1));
      l.rail.setAttribute('d', d);
      l.cars.forEach((el, i) => {
        if (places[i]) { el.setAttribute('transform', places[i]); el.removeAttribute('display'); } else el.setAttribute('display', 'none');
      });
      l.puffs.forEach((el, i) => {
        const age = (time / 3600 + i / l.puffs.length) % 1;
        const [x, y] = this.at(s - 20 * k - age * 190 * k);
        el.setAttribute('cx', x.toFixed(1));
        el.setAttribute('cy', (y - (84 + age * 54) * k).toFixed(1));
        el.setAttribute('r', ((5 + age * 17) * k).toFixed(1));
        el.setAttribute('opacity', s > 60 && s < this.total - 60 ? (1 - age).toFixed(2) : 0);
      });
    });
  }
}

/* ---------- Only animate what is on screen ---------- */
const scenes = [];
let looping = false;
function frame(time) {
  const live = scenes.filter((s) => s.visible);
  live.forEach((s) => s.draw(time));
  if (live.length && !document.hidden) requestAnimationFrame(frame); else looping = false;
}
function wake() { if (!looping && !reduceMotion) { looping = true; requestAnimationFrame(frame); } }
function addScene(el, scene) {
  scenes.push(scene);
  scene.layout();
  scene.draw(0);
  new IntersectionObserver(([e]) => { scene.visible = e.isIntersecting; if (scene.visible) wake(); }).observe(el);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
let lastWidth = window.innerWidth;
window.addEventListener('resize', () => {
  if (window.innerWidth === lastWidth) return; // phones fire resize when the address bar hides
  lastWidth = window.innerWidth;
  scenes.forEach((s) => { s.layout(); s.draw(performance.now()); });
});

/* ---------- Hero: behind "Ars", in front of "lan", once around the sun ---------- */
const hero = $('home');
const heroScene = {
  layout() {
    const W = hero.clientWidth; const H = hero.clientHeight;
    const phone = W < 700;
    const top = hero.getBoundingClientRect().top;
    const name = $('n-front').getBoundingClientRect();
    const start = $('n-back').getBoundingClientRect();
    const front = $('hero-front');
    this.train = new Train([$('hero-back'), front], phone ? 3 : 4, phone ? 0.5 : clamp(W / 1500, 0.62, 1));
    const y = name.top - top + name.height * 0.66;
    if (phone) {
      this.train.setPath(`M-420 ${y + 50} C -200 ${y + 50}, ${start.left} ${y + 14}, ${name.left} ${y} S ${W * 0.95} ${y - 40}, ${W + 420} ${y - 130}`);
    } else {
      const cx = W * 0.76; const cy = H * 0.31; const r = Math.min(H * 0.23, W * 0.145);
      this.train.setPath(`M-900 ${y + 110} C -500 ${y + 110}, ${start.left - 60} ${y + 40}, ${name.left} ${y + 6} S ${cx - r} ${cy + r}, ${cx} ${cy + r}
        A ${r} ${r} 0 1 0 ${cx - r} ${cy} A ${r} ${r} 0 0 0 ${cx} ${cy + r} S ${W * 0.95} ${cy + r - 10}, ${W + 900} ${cy - r}`);
    }
    // the front copy is only visible across "lan"; its edges fall in the gaps beside the letters
    const id = 'cut-name';
    const clip = make('clipPath', { id }, make('defs', {}, front));
    make('rect', { x: name.left, y: 0, width: name.width + (phone ? W : 14), height: H }, clip);
    front.querySelector('g').setAttribute('clip-path', `url(#${id})`);
    this.base = this.train.length + (phone ? 260 : 480);
  },
  draw(time) {
    const run = this.train.total;
    // starts already in view, then glides slowly and comes round again
    const s = (this.base + (reduceMotion ? 0 : time * 0.062)) % run;
    this.train.place(s, time);
  },
};

/* ---------- Trains between sections move with the scroll ---------- */
function interScene(box) {
  const kind = box.dataset.inter;
  return {
    layout() {
      const W = box.clientWidth; const H = box.clientHeight;
      const k = clamp(W / 1300, 0.55, 1.15);
      this.train = new Train([box.querySelector('.run')], kind === 'arrive' ? 3 : 4, k);
      const L = this.train.length + 80;
      if (kind === 'loop') {
        const r = H * 0.25; const cx = W * 0.56; const b = H * 0.66;
        this.train.setPath(`M${-L} ${H * 0.4} C ${-W * 0.1} ${H * 0.4}, ${W * 0.25} ${b}, ${cx} ${b} A ${r} ${r} 0 1 0 ${cx - r} ${b - r} A ${r} ${r} 0 0 0 ${cx} ${b} C ${W * 0.8} ${b}, ${W * 0.9} ${H * 0.3}, ${W + L} ${H * 0.2}`);
      } else if (kind === 'dip') {
        this.train.setPath(`M${-L} ${H * 0.3} C 0 ${H * 0.25}, ${W * 0.2} ${H * 0.75}, ${W * 0.5} ${H * 0.6} S ${W * 0.8} ${H * 0.2}, ${W + L} ${H * 0.35}`);
      } else {
        this.train.setPath(`M${-L} -30 C ${-W * 0.1} -20, ${W * 0.05} ${H - 8}, ${W * 0.3} ${H - 8} L ${W + L} ${H - 8}`);
      }
      this.W = W;
      this.s = null;
    },
    draw(time) {
      const r = box.getBoundingClientRect(); const vh = window.innerHeight;
      let p; let goal;
      if (kind === 'arrive') {
        p = reduceMotion ? 1 : clamp((vh - r.top) / (r.height + 60), 0, 1);
        goal = p * (this.train.length + 80 + this.W * 0.5 + this.train.length * 0.45);
      } else {
        p = reduceMotion ? 0.62 : clamp((vh - r.top) / (vh + r.height), 0, 1);
        goal = p * this.train.total;
      }
      // ease towards the scroll position so the ride stays soft
      this.s = this.s === null ? goal : this.s + (goal - this.s) * 0.09;
      this.train.place(this.s, time);
    },
  };
}
function startTrains() {
  addScene(hero, heroScene);
  document.querySelectorAll('[data-inter]').forEach((box) => addScene(box, interScene(box)));
}
// wait for the display font: the hero track is measured from the letters
const fontWait = new Promise((r) => { setTimeout(r, 2500); });
Promise.race([document.fonts ? document.fonts.load('700 100px Kalnia', 'Arslan').then(() => document.fonts.ready) : null, fontWait]).then(startTrains, startTrains);

/* ---------- Menu + current section ---------- */
const menuBtn = $('menu-btn');
const navLinks = $('nav-links');
function setMenu(open) {
  navLinks.classList.toggle('open', open);
  menuBtn.setAttribute('aria-expanded', String(open));
  menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}
menuBtn.addEventListener('click', () => setMenu(!navLinks.classList.contains('open')));
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && navLinks.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
});
const links = [...navLinks.querySelectorAll('a')];
links.forEach((a) => a.addEventListener('click', () => setMenu(false)));
const spy = new IntersectionObserver((entries) => entries.forEach((e) => {
  const link = links.find((a) => a.hash === `#${e.target.id}`);
  if (e.isIntersecting) link.setAttribute('aria-current', 'true'); else link.removeAttribute('aria-current');
}), { rootMargin: '-45% 0px -50% 0px' });
links.forEach((a) => spy.observe(document.querySelector(a.hash)));

/* ---------- MindStage gadget: answers come from the notes, or not at all ---------- */
const doubts = {
  blue: { note: 2, text: 'Air scatters blue light far more than red, so blue reaches your eyes from the whole sky. That is note 2.' },
  red: { note: 3, text: 'Evening light crosses much more air. The blue is gone by the time it reaches you, and red is left. That is note 3.' },
  train: { note: 0, text: "That isn't in your teacher's notes, so I won't make something up. (Look up, though.)" },
};
const kids = document.querySelectorAll('[data-ask]');
kids.forEach((kid) => {
  kid.setAttribute('aria-pressed', 'false');
  kid.addEventListener('click', () => {
    const d = doubts[kid.dataset.ask];
    kids.forEach((k) => k.setAttribute('aria-pressed', String(k === kid)));
    document.querySelectorAll('.notes li').forEach((li) => li.classList.toggle('hit', Number(li.dataset.n) === d.note));
    $('answer').textContent = d.text;
  });
});

/* ---------- Bio Mantra gadget: PM2.5 bands from the CPCB scale ---------- */
const bands = [
  [30, 'Good', 'You can count the windows across town.'],
  [60, 'Satisfactory', 'Fine for almost everyone.'],
  [90, 'Moderate', 'People with asthma may feel it.'],
  [120, 'Poor', 'Keep the long run for another day.'],
  [250, 'Very Poor', 'A good day to stay in and code.'],
  [Infinity, 'Severe', 'Where did the city go?'],
];
const pm = $('pm');
function showAir() {
  const v = Number(pm.value);
  const [, name, tip] = bands.find(([max]) => v <= max);
  const b = document.createElement('b');
  b.textContent = `${v} µg/m³, ${name}.`;
  $('pm-out').replaceChildren(b, ` ${tip}`);
  $('haze').setAttribute('opacity', Math.min(0.94, (v / 320) ** 0.75).toFixed(2));
}
pm.addEventListener('input', showAir);
showAir();

/* ---------- Yatra gadget: try every order of the stops, keep the shortest ---------- */
const places = [
  { name: 'Charbagh', x: 150, y: 340, on: true, start: true },
  { name: 'Bara Imambara', x: 84, y: 84, on: true },
  { name: 'Residency', x: 196, y: 186, on: false },
  { name: 'Hazratganj', x: 312, y: 262, on: true },
  { name: 'Ambedkar Park', x: 470, y: 150, on: true },
  { name: 'Dilkusha Kothi', x: 440, y: 352, on: false },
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
const pinBox = $('pins');
places.forEach((p) => {
  const g = make('g', p.start ? { class: 'pin' } : { class: 'pin', role: 'button', tabindex: '0', 'aria-label': p.name }, pinBox);
  make('circle', { cx: p.x, cy: p.y, r: 30, fill: 'transparent' }, g);
  make('circle', { class: 'dot', cx: p.x, cy: p.y, r: 15 }, g);
  p.num = make('text', { class: 'num', x: p.x, y: p.y + 6 }, g);
  const label = make('text', { x: p.x, y: p.y + 38, 'text-anchor': p.x < 100 ? 'start' : 'middle' }, g);
  if (p.x < 100) label.setAttribute('x', 36);
  label.textContent = p.name;
  p.el = g;
  if (p.start) return;
  const toggle = () => { p.on = !p.on; planTrip(); };
  g.addEventListener('click', toggle);
  g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
});
const autoFly = $('auto-fly');
let flight = 0;
function planTrip() {
  const chosen = places.filter((p) => p.on && !p.start);
  const { order, tried } = shortest(places[0], chosen);
  places.forEach((p) => {
    const i = order.indexOf(p);
    p.el.classList.toggle('on', i >= 0);
    if (!p.start) p.el.setAttribute('aria-pressed', String(i >= 0));
    p.num.textContent = i >= 0 ? i + 1 : '';
  });
  $('route').setAttribute('d', order.length > 1 ? `M${order.map((p) => `${p.x} ${p.y}`).join('L')}` : '');
  $('map-out').textContent = !chosen.length ? 'Tap a place to start the trip.'
    : `${order.map((p) => p.name).join(', ')}. I tried ${tried === 1 ? 'the only order' : `all ${tried} orders`} and kept the shortest.`;
  flyAuto(order);
}
function flyAuto(order) {
  flight += 1;
  const me = flight;
  const put = (x, y, flip) => autoFly.setAttribute('transform', `translate(${x.toFixed(1)} ${(y - 26).toFixed(1)})${flip ? ' scale(-1 1)' : ''}`);
  const last = order[order.length - 1];
  if (reduceMotion || order.length < 2) { put(last.x, last.y, false); return; }
  const legs = order.slice(1).map((b, i) => ({ a: order[i], b, len: dist(order[i], b) }));
  const total = legs.reduce((t, l) => t + l.len, 0);
  const t0 = performance.now();
  requestAnimationFrame(function step(now) {
    if (me !== flight) return;
    let d = Math.min(total, Math.max(0, (now - t0) * 0.17));
    const done = d >= total;
    const leg = legs.find((l) => { if (d <= l.len + 0.001) return true; d -= l.len; return false; }) || legs[legs.length - 1];
    const t = clamp(d / leg.len, 0, 1);
    put(leg.a.x + (leg.b.x - leg.a.x) * t, leg.a.y + (leg.b.y - leg.a.y) * t - Math.sin(t * Math.PI) * 26, leg.b.x < leg.a.x);
    if (!done) requestAnimationFrame(step);
  });
}
planTrip();

/* ---------- Contest board: letters flip into place once ---------- */
const glyphs = 'ABCDEFGHIKLMNOPRSTUVYZ0123456789';
const flaps = [...document.querySelectorAll('[data-flap]')].map((td) => {
  const text = td.textContent;
  const cells = document.createElement('span');
  cells.className = 'cells';
  cells.setAttribute('aria-hidden', 'true');
  const tiles = [...text].map((ch) => {
    const i = document.createElement('i');
    if (ch === ' ') i.className = 'sp';
    i.textContent = ch.toUpperCase();
    cells.appendChild(i);
    return { i, ch: ch.toUpperCase() };
  });
  const sr = document.createElement('span');
  sr.className = 'sr';
  sr.textContent = text;
  td.replaceChildren(sr, cells);
  return tiles;
});
if (!reduceMotion) {
  new IntersectionObserver(([e], ob) => {
    if (!e.isIntersecting) return;
    ob.disconnect();
    let tick = 0;
    const timer = setInterval(() => {
      tick += 1;
      let busy = false;
      flaps.forEach((tiles, row) => tiles.forEach(({ i, ch }, col) => {
        if (ch === ' ') return;
        const settle = 5 + row * 2 + col * 2;
        if (tick < settle) { busy = true; i.textContent = glyphs[(tick * 7 + row * 5 + col * 11) % glyphs.length]; } else i.textContent = ch;
      }));
      if (!busy) clearInterval(timer);
    }, 55);
  }, { threshold: 0.3 }).observe(document.querySelector('.flap'));
}

/* ---------- Five hidden daydreams ---------- */
const toast = $('toast');
let toastTimer;
function say(text, ms = 4200) {
  toast.textContent = text;
  toast.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('on'), ms);
}
const pulse = (el, cls, ms) => { el.classList.add(cls); setTimeout(() => el.classList.remove(cls), ms); };
const dreams = {
  sun: { line: 'You swapped the sun for the moon. I do that most nights.', act: () => hero.classList.toggle('night') },
  kite: { line: 'More string! The kite is showing off now.', act: (el) => pulse(el, 'go-up', 1100) },
  swim: { line: 'Freestyle through a cloud. Same stroke I swim in a pool.', act: (el) => pulse(el, 'fast', 2500) },
  auto: { line: 'An auto with wings. No traffic, same bargaining.', act: () => flyAuto(places.filter((p) => p.on)) },
  kettle: { line: 'Chai is ready. The kettle runs on steam, so it flies.', act: (el) => pulse(el, 'boil', 1300) },
};
const found = new Set();
document.querySelectorAll('[data-dream]').forEach((el) => {
  const key = el.dataset.dream;
  const go = () => {
    dreams[key].act(el);
    const fresh = !found.has(key);
    found.add(key);
    $('punch-text').textContent = `Daydreams found: ${found.size} of 5`;
    [...$('holes').children].forEach((h, i) => h.classList.toggle('on', i < found.size));
    if (fresh && found.size === 5) { say('All five daydreams found. Clear the tracks!', 6500); finale(); } else if (fresh) say(`${dreams[key].line} ${found.size} of 5 found.`);
  };
  el.addEventListener('click', go);
  if (el.tagName !== 'BUTTON') el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
});

/* All five found: the train flies across the whole screen, loop included */
function finale() {
  if (reduceMotion) return;
  const svg = $('finale');
  svg.classList.add('on');
  const W = window.innerWidth; const H = window.innerHeight;
  const train = new Train([svg], 6, clamp(W / 1100, 0.6, 1.3));
  const L = train.length + 100; const r = Math.min(W * 0.32, H * 0.26); const cx = W / 2; const b = H * 0.72;
  train.setPath(`M${-L} ${H * 0.3} C 0 ${H * 0.3}, ${W * 0.2} ${b}, ${cx} ${b} A ${r} ${r} 0 1 0 ${cx - r} ${b - r} A ${r} ${r} 0 0 0 ${cx} ${b} C ${W * 0.8} ${b}, ${W} ${H * 0.4}, ${W + L} ${H * 0.2}`);
  const t0 = performance.now();
  requestAnimationFrame(function step(now) {
    const p = (now - t0) / 7000;
    if (p >= 1) { svg.classList.remove('on'); svg.textContent = ''; return; }
    train.place(Math.max(0, p) * train.total, now);
    requestAnimationFrame(step);
  });
}

/* ---------- Copy email + footer year ---------- */
$('copy-email').addEventListener('click', async (e) => {
  const { email } = e.currentTarget.dataset;
  try { await navigator.clipboard.writeText(email); say('Email copied.'); } catch { say(email); }
});
$('year').textContent = new Date().getFullYear();
