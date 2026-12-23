/* Scroll choreography with GSAP (ScrollTrigger, SplitText, DrawSVG) and Lenis.
   None of it runs when the device asks for reduced motion. */
/* Speed, as a camera with a slow shutter sees it: only the lights of cars on a wet bend.
   Each trail is a line on the ground, seen in perspective, drawn up to where it has driven. */
let driven = 1;
function drawTrails(p) {
  driven = p;
  const box = $('trails');
  const k = Math.min(window.devicePixelRatio || 1, 1.5);
  const W = box.width = Math.round(box.clientWidth * k);
  const H = box.height = Math.round(box.clientHeight * k);
  const c = box.getContext('2d');
  const day = root.classList.contains('day');
  c.globalCompositeOperation = day ? 'source-over' : 'lighter';
  c.lineCap = 'butt';
  const f = Math.max(W * 0.5, H * 0.8);
  const at = (x, up, z) => [W * 0.6 + ((x + 0.011 * z * z - 0.25 * z) / z) * f, H * 0.2 + ((1.5 - up) / z) * f * 0.62];
  for (let i = 0; i < 34; i += 1) {
    const away = i % 2 === 0;
    const r = (n) => Math.abs(Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1;
    const lane = away ? 0.5 + r(1) * 3.6 : -0.7 - r(1) * 3.8;
    const up = 0.35 + r(2) * 0.55;
    const colour = away ? (day ? '122, 20, 34' : '255, 42, 24') : (day ? '150, 104, 44' : (r(3) > 0.4 ? '255, 226, 178' : '206, 222, 255'));
    const reach = Math.min(1, Math.max(0, p * 1.5 - r(4) * 0.5));
    const steps = 56;
    /* tail lights drive away from you, headlights come towards you */
    const depth = (t) => 0.45 * (30 / 0.45) ** (away ? t : 1 - t);
    let from = at(lane, up, depth(0));
    for (let s = 1; s <= steps * reach; s += 1) {
      const z = depth(s / steps);
      const to = at(lane, up, z);
      const fade = Math.min(1, (30 - z) / 12 + 0.12);
      [[11, 0.05], [4, 0.13], [1.3, 0.7]].forEach(([w, o]) => {
        c.strokeStyle = `rgba(${colour}, ${o * fade * (0.45 + r(5) * 0.55)})`;
        c.lineWidth = Math.max(0.6, (w * k * 2.1) / z ** 0.8);
        c.beginPath(); c.moveTo(...from); c.lineTo(...to); c.stroke();
      });
      from = to;
    }
  }
}

(function motion() {
  drawTrails(1);
  window.addEventListener('resize', () => drawTrails(driven));
  document.addEventListener('flight', () => drawTrails(driven));
  if (reduceMotion || !window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger, SplitText, DrawSVGPlugin);
  ScrollTrigger.config({ ignoreMobileResize: true });
  gsap.defaults({ ease: 'power2.out' });
  const all = (q) => gsap.utils.toArray(q);
  const mouse = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const scrub = (trigger, start = 'top bottom', end = 'bottom top') => ({ trigger, start, end, scrub: 0.7 });
  const once = (trigger, start = 'top 80%') => ({ trigger, start, once: true });

  if (window.Lenis) {
    const lenis = new Lenis({ lerp: 0.085, anchors: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  const fonts = document.fonts ? document.fonts.ready : Promise.resolve();
  Promise.race([fonts, new Promise((r) => { setTimeout(r, 2500); })]).then(() => {
    pencil(); throughTheWindow(); trainOfThought(); reveal(); objects(); speed(); breeze(); if (mouse) lamp();
    ScrollTrigger.refresh();
  });

  /* ---------- Construction lines, measured from the real letters and never rubbed out ---------- */
  function pencil() {
    const h1 = $('name');
    const box = h1.getBoundingClientRect();
    const split = new SplitText(h1, { type: 'chars', aria: 'none' });
    const chars = split.chars.map((c) => c.getBoundingClientRect()).map((r) => ({ x: r.left - box.left, y: r.top - box.top, w: r.width, h: r.height }));
    split.revert();
    const svg = make('svg', { class: 'pencil', width: box.width, height: box.height, 'aria-hidden': 'true' });
    const f = make('filter', { id: 'graphite', x: '-20%', y: '-20%', width: '140%', height: '140%' }, svg);
    make('feTurbulence', { baseFrequency: '.035', numOctaves: 3, seed: 4 }, f); make('feDisplacementMap', { in: 'SourceGraphic', scale: 3.2 }, f);
    const g = make('g', { filter: 'url(#graphite)' }, svg);
    const line = (d) => make('path', { d }, g);
    const size = parseFloat(getComputedStyle(h1).fontSize);
    [chars.slice(0, 6), chars.slice(6)].forEach((row, i) => {
      const base = row[0].y + row[0].h / 2 + size * 0.345;
      const a = row[0].x - size * 0.3; const b = row[row.length - 1].x + row[row.length - 1].w + size * (i ? 0.9 : 0.35);
      [0, 0.49, 0.715].forEach((k, j) => line(`M${a - j * 9} ${base - size * k + 1}L${b + j * 14} ${base - size * k - 2}`));
      row.forEach((c, j) => { if (j % 2 === i) line(`M${c.x - 1} ${base + size * 0.12}l${size * 0.05} ${-size * 0.98}`); });
      const o = row[i ? 2 : 4]; const r = size * 0.29;
      line(`M${o.x + o.w / 2 - r} ${base - size * 0.25}a${r} ${r} 0 1 1 ${r * 2} 3a${r} ${r * 1.04} 0 1 1 ${-r * 2 - 5} -7`);
    });
    h1.appendChild(svg);
    gsap.from(g.children, { drawSVG: '0%', duration: 1.1, stagger: 0.07, delay: 1.1, ease: 'power1.inOut' });
    gsap.from('.hero-line, .hero-intro, .hero .go, .hero-links', { autoAlpha: 0, y: 14, duration: 0.9, stagger: 0.12, delay: 1 });
  }

  /* ---------- Lean towards the window until you are through it ---------- */
  function throughTheWindow() {
    const cabin = $('cabin');
    const img = $('wall');
    const tall = window.matchMedia('(max-aspect-ratio: 1/1)');
    const shape = () => (tall.matches ? { x: 0.5, y: 0.215, w: 0.46, h: 0.344, px: 0.5, py: 0, r: 900 / 1636 } : { x: 0.7, y: 0.44, w: 0.188, h: 0.474, px: 0.7, py: 0.5, r: 2200 / 1238 });
    /* where the glass is on screen, given object-fit: cover */
    const hole = () => {
      const s = shape(); const W = img.offsetWidth; const H = img.offsetHeight;
      const w = Math.max(W, H * s.r); const h = w / s.r;
      return { x: (W - w) * s.px + s.x * w, y: img.offsetTop + (H - h) * s.py + s.y * h, zoom: Math.max(W / (s.w * w), H / (s.h * h)) * 1.75 };
    };
    gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '#home', start: 'top top', end: '+=130%', pin: true, scrub: 0.6, invalidateOnRefresh: true } })
      .fromTo(cabin, { scale: 1, transformOrigin: () => { const o = hole(); return `${o.x}px ${o.y}px`; } }, { scale: () => hole().zoom, duration: 1, ease: 'power2.in' }, 0)
      .to('#hero-in', { autoAlpha: 0, x: -80, duration: 0.3 }, 0.02);
    if (mouse) {
      const x = gsap.quickTo(img, 'x', { duration: 1.2 }); const y = gsap.quickTo(img, 'y', { duration: 1.2 });
      gsap.set(img, { scale: 1.02 });
      $('home').addEventListener('pointermove', (e) => { x((0.5 - e.clientX / window.innerWidth) * 16); y((0.5 - e.clientY / window.innerHeight) * 10); }, { passive: true });
    }
  }

  /* ---------- The night train ---------- */
  function trainOfThought() {
    const words = new SplitText('#thought-line', { type: 'words', aria: 'auto' }).words;
    const W = () => window.innerWidth;
    gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '#thought', start: 'top top', end: '+=150%', pin: true, scrub: 0.8, invalidateOnRefresh: true } })
      .from(words, { autoAlpha: 0, y: 40, stagger: 0.035, duration: 0.12, ease: 'power2.out' }, 0)
      .fromTo('#train', { x: () => -$('train').offsetWidth * 0.95, y: 60, rotation: -2.5 }, { x: () => W() * 1.02, y: -90, rotation: -3.5, duration: 1 }, 0)
      .fromTo('.v1', { x: 0 }, { x: () => -W() * 0.25, duration: 1 }, 0)
      .fromTo('.v2', { x: 0 }, { x: () => -W() * 0.4, duration: 1 }, 0)
      .from('#thought-end', { autoAlpha: 0, duration: 0.12 }, 0.66);
    gsap.to('.puff', { xPercent: -14, yPercent: -10, scale: 1.12, duration: 3.2, ease: 'sine.inOut', yoyo: true, repeat: -1, stagger: 0.6 });
  }

  /* ---------- Words surface out of the dark ---------- */
  function reveal() {
    all('.dream .big, .proof .big, .about .big, .proj h3').forEach((h) => {
      const target = h;
      const { chars } = new SplitText(target, { type: 'words,chars', aria: 'auto' });
      gsap.from(chars, { autoAlpha: 0, y: () => gsap.utils.random(-26, 26), x: () => gsap.utils.random(-14, 14), rotation: () => gsap.utils.random(-9, 9), duration: 1.3, ease: 'power3.out', stagger: { amount: 0.5, from: 'random' }, scrollTrigger: once(h, 'top 86%') });
    });
    all('.dream-line, .lead').forEach((p) => {
      const { lines } = new SplitText(p, { type: 'lines', aria: 'auto' });
      gsap.from(lines, { autoAlpha: 0, x: (i) => (i % 2 ? 36 : -36), duration: 1.2, stagger: 0.14, scrollTrigger: once(p, 'top 88%') });
    });
    all('.pts').forEach((ul) => gsap.from(ul.children, { autoAlpha: 0, y: 26, duration: 0.8, stagger: 0.12, scrollTrigger: once(ul, 'top 86%') }));
    gsap.from('.proof tbody tr', { autoAlpha: 0, y: 24, duration: 0.8, stagger: 0.09, scrollTrigger: once('.proof table', 'top 84%') });
  }

  /* ---------- Objects float, and answer when touched ---------- */
  function objects() {
    gsap.fromTo('.book > img', { y: 70, rotation: -5, scale: 0.86 }, { y: 0, rotation: 0, scale: 1, ease: 'none', scrollTrigger: scrub('.book', 'top bottom', 'top 38%') });
    document.addEventListener('answered', () => gsap.fromTo('#answer', { autoAlpha: 0, y: -26 }, { autoAlpha: 1, y: 0, duration: 0.8 }));
    gsap.fromTo('.jar', { y: 90 }, { y: -50, ease: 'none', scrollTrigger: scrub('.dome') });
    gsap.fromTo('.smog img', { xPercent: -10 }, { xPercent: 12, duration: 9, ease: 'sine.inOut', yoyo: true, repeat: -1, stagger: 2 });
    /* the city takes one long breath when you arrive, unless you got to the slider first */
    const air = { v: 300 };
    const breathe = gsap.to(air, { v: 58, duration: 3.6, ease: 'sine.inOut', paused: true, onUpdate: () => { pm.value = Math.round(air.v); showAir(); } });
    ['pointerdown', 'keydown'].forEach((e) => pm.addEventListener(e, () => breathe.kill(), { once: true }));
    ScrollTrigger.create({ ...once('.jar', 'top 45%'), onEnter: () => breathe.play() });
    gsap.from('.pin', { autoAlpha: 0, duration: 0.9, stagger: 0.16, scrollTrigger: { ...once('.map', 'top 70%'), onEnter: () => document.dispatchEvent(new Event('travel')) } });
  }

  /* the longer you scroll, the further the lights have driven */
  function speed() {
    const drive = { p: 0 };
    gsap.to(drive, { p: 1, ease: 'none', onUpdate: () => drawTrails(drive.p), scrollTrigger: scrub('#proof', 'top 75%', 'top -10%') });
    drawTrails(0);
  }

  /* leaves move in the wind that comes before rain */
  function breeze() {
    gsap.fromTo('.leaves', { rotation: -1.6, x: 0 }, { rotation: 2.4, x: -16, duration: 3.4, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    gsap.fromTo('.portrait', { y: 120, rotation: 1.6 }, { y: -30, rotation: 0, ease: 'none', scrollTrigger: scrub('.about', 'top 90%', 'bottom 80%') });
    gsap.from('.about-copy > p', { autoAlpha: 0, y: 30, duration: 1.1, stagger: 0.2, scrollTrigger: once('.about-copy', 'top 55%') });
  }

  /* ---------- The reading lamp is curious about your hand ---------- */
  function lamp() {
    const x = gsap.quickTo('#lamp-glow', 'x', { duration: 0.9, ease: 'power3' }); const y = gsap.quickTo('#lamp-glow', 'y', { duration: 0.9, ease: 'power3' });
    window.addEventListener('pointermove', (e) => { x(e.clientX); y(e.clientY); }, { passive: true });
    window.addEventListener('pointermove', () => gsap.to('#lamp-glow', { opacity: 1, duration: 1.2 }), { once: true });
  }
}());
