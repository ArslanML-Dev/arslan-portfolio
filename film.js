/* The camera. Each landscape is pinned while you scroll, and every change of scene has its own cut:
   fly over the rock, open from the waterline, disappear into fog, pan down the road, cut to black, dissolve.
   Scroll position is the only clock, so scrolling back plays it in reverse. Skipped for reduced motion. */

/* load a landscape shortly before it is needed */
const plates = new IntersectionObserver((entries) => entries.forEach((e) => {
  if (e.isIntersecting) { e.target.classList.add('on'); plates.unobserve(e.target); }
}), { rootMargin: '250% 0px' });
document.querySelectorAll('.plate').forEach((p) => plates.observe(p));

(function film() {
  if (reduceMotion || !window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  root.classList.add('film');

  if (window.Lenis) {
    const lenis = new Lenis({ lerp: 0.09, anchors: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  const turn = () => window.innerHeight * 0.7;
  /* one timeline per change of scene, running over the first 70% of a screen of the new scene */
  const cut = (scene) => gsap.timeline({
    defaults: { ease: 'none', duration: 1 },
    scrollTrigger: { trigger: scene, start: 'top top', end: () => `+=${turn()}`, scrub: 0.5, invalidateOnRefresh: true },
  });
  /* a slow camera move that lasts as long as the scene does */
  const move = (scene, from, to) => gsap.fromTo(`${scene} .plate`, from, {
    ...to, ease: 'none', scrollTrigger: { trigger: scene, start: 'top top', end: 'bottom top', scrub: 0.8 },
  });
  const titleIn = (tl, scene, at = 0.55) => tl.from(`${scene} .title > *`, { autoAlpha: 0, y: 50, stagger: 0.12, duration: 0.35, ease: 'power2.out' }, at);

  /* the title steps aside as the facts arrive */
  gsap.utils.toArray('.scene .title').forEach((t) => gsap.to(t, {
    autoAlpha: 0, y: -60, ease: 'none', scrollTrigger: { trigger: t.closest('.scene').querySelector('.card'), start: 'top 96%', end: 'top 58%', scrub: 0.3 },
  }));

  /* 1. Opening: push in, pass the summit, and the rock fills the frame */
  gsap.timeline({ defaults: { ease: 'none', duration: 1 }, scrollTrigger: { trigger: '#home', start: 'top top', end: () => `+=${window.innerHeight * 1.1}`, scrub: 0.6, invalidateOnRefresh: true } })
    .to('.intro', { autoAlpha: 0, duration: 0.25 }, 0.02)
    .to('.far', { scale: 1.12 }, 0)
    .to('#name', { yPercent: 46, scale: 0.94 }, 0)
    .to('.near', { scale: 3.4, ease: 'power2.in' }, 0);

  /* 2. The lake opens from its own waterline, top and bottom together */
  titleIn(cut('#mindstage')
    .fromTo('#mindstage .shot', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, 0)
    .fromTo('#mindstage .shot', { clipPath: 'inset(50% 0% 50% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'power2.inOut' }, 0), '#mindstage');
  move('#mindstage', { scale: 1.22 }, { scale: 1 });

  /* 3. Fog takes the lake, then thins over the hills to whatever the slider says */
  const fog = { v: 1 };
  titleIn(cut('#biomantra')
    .fromTo('#biomantra .shot', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.45 }, 0)
    .fromTo(fog, { v: 1 }, { v: 0, duration: 0.55, onUpdate: () => { setFog(fog.v); } }, 0.45), '#biomantra', 0.62);
  setFog(1);
  move('#biomantra', { scale: 1.2, xPercent: 5 }, { scale: 1.2, xPercent: -5 });

  /* 4. A pan to the right, then straight down the road */
  titleIn(cut('#yatra')
    .fromTo('#yatra .shot', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, 0)
    .fromTo('#yatra .shot', { xPercent: 100 }, { xPercent: 0, ease: 'power3.inOut' }, 0)
    .fromTo('#biomantra .shot', { xPercent: 0 }, { xPercent: -45, ease: 'power3.inOut' }, 0), '#yatra', 0.7);
  move('#yatra', { scale: 1 }, { scale: 1.7 });

  /* 5. Cut to black, then four numbers on the beat */
  const beats = gsap.utils.toArray('.cut');
  cut('#proof').fromTo('#proof .shot', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, 0.2);
  const reel = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '#proof', start: () => `top+=${window.innerHeight * 0.35} top`, end: () => `+=${window.innerHeight * 2.3}`, scrub: 0.3, invalidateOnRefresh: true } });
  gsap.set('#proof .plate', { autoAlpha: 0 });
  beats.forEach((b, i) => {
    reel.set(b, { autoAlpha: 1 }, i + 0.02)
      .fromTo(b.firstElementChild, { scale: 1.16 }, { scale: 1, duration: 0.96 }, i + 0.02)
      .set('#proof .plate', { autoAlpha: 0.55, scale: 1.9 - i * 0.28, xPercent: [18, -16, 9, 0][i], yPercent: [14, 8, -6, 0][i] }, i + 0.02);
    if (i < beats.length - 1) reel.set([b, '#proof .plate'], { autoAlpha: 0 }, i + 0.99);
    else reel.to(b, { autoAlpha: 0, duration: 0.25 }, i + 1).to('#proof .plate', { autoAlpha: 1, duration: 0.25 }, i + 1);
  });

  /* 6. The only slow dissolve on the page */
  titleIn(cut('#about').fromTo('#about .shot', { autoAlpha: 0 }, { autoAlpha: 1, ease: 'sine.inOut' }, 0), '#about');
  move('#about', { scale: 1.18, yPercent: 4 }, { scale: 1, yPercent: 0 });

  document.addEventListener('answered', () => gsap.fromTo('#answer', { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.5 }));
  ScrollTrigger.create({ trigger: '#yatra .demo', start: 'top 70%', once: true, onEnter: travel });
  if (document.fonts) document.fonts.ready.then(() => ScrollTrigger.refresh());
}());
