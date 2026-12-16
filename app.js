/* Arslan Khan portfolio: small, dependency-free interactions ("daydream" build). */
document.documentElement.classList.add('js');

const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const reduceMotion = motionQuery.matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ---------- Day / night dream ---------- */
const root = document.documentElement;
const themeBtn = document.getElementById('theme-toggle');
const themeMeta = document.querySelector('meta[name="theme-color"]');

function setTheme(theme, save) {
  const night = theme === 'night';
  if (night) root.dataset.theme = 'night'; else delete root.dataset.theme;
  themeBtn.setAttribute('aria-pressed', String(night));
  themeBtn.setAttribute('aria-label', night ? 'Switch to day dream' : 'Switch to night dream');
  if (themeMeta) themeMeta.setAttribute('content', night ? '#0f0c24' : '#f7efe6');
  if (save) {
    try { localStorage.setItem('dream-theme', theme); } catch { /* private mode */ }
  }
}
let savedTheme = null;
try { savedTheme = localStorage.getItem('dream-theme'); } catch { /* private mode */ }
setTheme(savedTheme || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'night' : 'day'), false);
themeBtn.addEventListener('click', () => setTheme(root.dataset.theme === 'night' ? 'day' : 'night', true));

/* ---------- Navbar + scroll progress ---------- */
const navbar = document.getElementById('navbar');
const scrollLine = document.getElementById('scroll-line');
let scrollTicking = false;
function onScroll() {
  scrollTicking = false;
  const y = window.scrollY;
  navbar.classList.toggle('scrolled', y > 10);
  const max = document.documentElement.scrollHeight - window.innerHeight;
  scrollLine.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
}
window.addEventListener('scroll', () => {
  if (!scrollTicking) { scrollTicking = true; requestAnimationFrame(onScroll); }
}, { passive: true });
onScroll();

/* ---------- Hamburger menu ---------- */
const hamburger = document.getElementById('hamburger');
const navLinks = document.getElementById('nav-links');
function setMenu(open) {
  navLinks.classList.toggle('open', open);
  hamburger.setAttribute('aria-expanded', String(open));
  hamburger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  document.body.style.overflow = open ? 'hidden' : '';
  navbar.classList.toggle('menu-open', open);
}
hamburger.addEventListener('click', () => setMenu(!navLinks.classList.contains('open')));
navLinks.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && navLinks.classList.contains('open')) {
    setMenu(false);
    hamburger.focus();
  }
});

/* ---------- Active nav link ---------- */
const sectionLinks = document.querySelectorAll('.nav-link[data-section]');
const sections = [...sectionLinks].map((l) => document.getElementById(l.dataset.section)).filter(Boolean);
if ('IntersectionObserver' in window) {
  const navObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      sectionLinks.forEach((l) => {
        const on = l.dataset.section === entry.target.id;
        l.classList.toggle('active', on);
        if (on) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach((s) => navObserver.observe(s));
}

/* ---------- Reveal on scroll (blur -> sharp) ---------- */
const revealEls = document.querySelectorAll('.reveal');
if (reduceMotion || !('IntersectionObserver' in window)) {
  revealEls.forEach((el) => el.classList.add('visible'));
} else {
  const revealObserver = new IntersectionObserver((entries, obs) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  revealEls.forEach((el) => revealObserver.observe(el));
}

/* ---------- Count-up numbers (final values are already in the HTML) ---------- */
function countUp(el) {
  const target = Number(el.dataset.count);
  const suffix = el.dataset.suffix || '';
  const duration = 1400;
  const start = performance.now();
  const step = (now) => {
    const t = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = Math.round(target * eased) + suffix;
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
if (!reduceMotion && 'IntersectionObserver' in window) {
  const statObserver = new IntersectionObserver((entries, obs) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        countUp(entry.target);
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.6 });
  document.querySelectorAll('.stat-num[data-count]').forEach((el) => statObserver.observe(el));
}

/* ---------- Typed "daydreaming about ..." line ---------- */
const typedEl = document.getElementById('typed');
const dreams = ['RAG classrooms', 'cleaner air', 'smarter trips', 'shipping the next one'];
if (typedEl && !reduceMotion) {
  let i = 0;
  let chars = dreams[0].length;
  let deleting = true;
  const tick = () => {
    const word = dreams[i];
    if (deleting) {
      chars -= 1;
      if (chars <= 0) { deleting = false; i = (i + 1) % dreams.length; }
    } else {
      chars += 1;
      if (chars >= dreams[i].length) { deleting = true; typedEl.textContent = dreams[i]; setTimeout(tick, 2200); return; }
    }
    typedEl.textContent = (deleting ? word : dreams[i]).slice(0, Math.max(chars, 0));
    setTimeout(tick, deleting ? 45 : 85);
  };
  setTimeout(tick, 2600);
}

/* ---------- Project demo players ---------- */
const STEP_MS = 2800;
document.querySelectorAll('[data-demo]').forEach((demo) => {
  const stage = demo.querySelector('.demo-stage');
  const buttons = [...demo.querySelectorAll('[data-go]')];
  const toggle = demo.querySelector('[data-toggle]');
  const total = Number(demo.dataset.steps) || buttons.length;
  let step = 0;
  let timer = null;
  let visible = false;
  let paused = reduceMotion;
  demo.style.setProperty('--step-ms', `${STEP_MS}ms`);

  const show = (n) => {
    step = (n + total) % total;
    stage.dataset.step = String(step);
    buttons.forEach((b, idx) => {
      b.classList.remove('on');
      if (idx === step) { void b.offsetWidth; b.classList.add('on'); }
      b.setAttribute('aria-pressed', String(idx === step));
    });
  };
  const stop = () => { clearInterval(timer); timer = null; };
  const start = () => {
    stop();
    if (!paused && visible) timer = setInterval(() => show(step + 1), STEP_MS);
  };
  const setPaused = (p) => {
    paused = p;
    demo.classList.toggle('paused', p);
    toggle.textContent = p ? '▶' : '❚❚';
    toggle.setAttribute('aria-label', p ? 'Play animation' : 'Pause animation');
    start();
  };

  buttons.forEach((b) => b.addEventListener('click', () => { show(Number(b.dataset.go)); start(); }));
  toggle.addEventListener('click', () => setPaused(!paused));
  show(0);
  setPaused(paused);

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start(); else stop();
    }, { threshold: 0.35 }).observe(demo);
  } else {
    visible = true;
    start();
  }
});

/* ---------- Floating motes / stars canvas ---------- */
const canvas = document.getElementById('motes');
if (canvas && canvas.getContext && !reduceMotion) {
  const ctx = canvas.getContext('2d');
  let w = 0; let h = 0; let dpr = 1;
  let motes = [];
  let mx = 0; let my = 0;
  let running = true;

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.round(Math.min(70, (w * h) / 22000));
    motes = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 1.8 + 0.6,
      vy: -(Math.random() * 0.25 + 0.05),
      vx: (Math.random() - 0.5) * 0.15,
      phase: Math.random() * Math.PI * 2,
      depth: Math.random() * 0.8 + 0.2,
    }));
  };

  const draw = (t) => {
    if (!running) return;
    ctx.clearRect(0, 0, w, h);
    const night = root.dataset.theme === 'night';
    for (const m of motes) {
      m.y += m.vy; m.x += m.vx;
      if (m.y < -10) { m.y = h + 10; m.x = Math.random() * w; }
      if (m.x < -10) m.x = w + 10; else if (m.x > w + 10) m.x = -10;
      const tw = 0.5 + 0.5 * Math.sin(t / 900 + m.phase);
      const px = m.x + mx * 18 * m.depth;
      const py = m.y + my * 18 * m.depth;
      ctx.beginPath();
      ctx.arc(px, py, m.r * (night ? 1 : 1.4), 0, Math.PI * 2);
      ctx.fillStyle = night
        ? `rgba(230, 224, 255, ${0.25 + tw * 0.7})`
        : `rgba(255, 255, 255, ${0.35 + tw * 0.55})`;
      ctx.fill();
    }
    requestAnimationFrame(draw);
  };

  resize();
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => {
    running = !document.hidden;
    if (running) requestAnimationFrame(draw);
  });
  if (finePointer) {
    window.addEventListener('pointermove', (e) => {
      mx = e.clientX / w - 0.5;
      my = e.clientY / h - 0.5;
    }, { passive: true });
  }
  requestAnimationFrame(draw);
}

/* ---------- Soft cursor glow + gentle tilt (desktop only) ---------- */
if (finePointer && !reduceMotion) {
  const glow = document.getElementById('cursor-glow');
  let gx = 0; let gy = 0; let tx = 0; let ty = 0; let glowRunning = false;
  const follow = () => {
    gx += (tx - gx) * 0.12; gy += (ty - gy) * 0.12;
    glow.style.transform = `translate3d(${gx}px, ${gy}px, 0)`;
    if (Math.abs(tx - gx) + Math.abs(ty - gy) > 0.5) requestAnimationFrame(follow); else glowRunning = false;
  };
  window.addEventListener('pointermove', (e) => {
    tx = e.clientX; ty = e.clientY;
    glow.classList.add('on');
    if (!glowRunning) { glowRunning = true; requestAnimationFrame(follow); }
  }, { passive: true });
  document.addEventListener('pointerleave', () => glow.classList.remove('on'));

  document.querySelectorAll('[data-tilt]').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = `perspective(900px) rotateX(${(-y * 6).toFixed(2)}deg) rotateY(${(x * 6).toFixed(2)}deg) translateY(-4px)`;
    });
    card.addEventListener('pointerleave', () => { card.style.transform = ''; });
  });

  const portrait = document.getElementById('portrait');
  if (portrait) {
    window.addEventListener('pointermove', (e) => {
      const x = e.clientX / window.innerWidth - 0.5;
      const y = e.clientY / window.innerHeight - 0.5;
      portrait.style.transform = `translate3d(${(x * 14).toFixed(1)}px, ${(y * 14).toFixed(1)}px, 0)`;
    }, { passive: true });
  }
}

/* ---------- Copy email ---------- */
const copyBtn = document.getElementById('copy-email');
const copyStatus = document.getElementById('copy-status');
if (copyBtn) {
  copyBtn.addEventListener('click', async () => {
    const email = copyBtn.dataset.email;
    try {
      await navigator.clipboard.writeText(email);
      copyStatus.textContent = 'Email copied. Talk soon ✦';
    } catch {
      copyStatus.textContent = email;
    }
    setTimeout(() => { copyStatus.textContent = ''; }, 3000);
  });
}

/* ---------- Footer year ---------- */
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();
