/* The score. The opening has its own take (assets/score/opening.py); after it, four loops on one clock
   (assets/score/score.py) are mixed by scene.
   Nothing is downloaded or played until the button is pressed. */
(function score() {
  const btn = $('sound');
  const LOOP = 53.3333; const LEAD = 0.5; /* the files carry half a second of wrapped audio on each side */
  /* scene: [ground, tune, drive, crowd] */
  const mixes = {
    home: [0.9, 0.35, 0.9, 0], mindstage: [0.9, 1, 0, 0], biomantra: [1, 0.45, 0, 0], yatra: [0.8, 0.9, 0.6, 0],
    proof: [0.3, 0, 1.3, 0], about: [0.9, 0.6, 0, 0], skills: [0.7, 0.5, 0, 0], contact: [0.4, 0, 0, 1.1],
  };
  const names = ['ground', 'tune', 'drive', 'crowd'];
  let ctx; let master; let gains; let on = false; let scene = 'home'; let loading; let opening;

  function mix(seconds = 1.6) {
    if (gains) gains.forEach((g, i) => g.gain.setTargetAtTime(opening ? 0 : mixes[scene][i], ctx.currentTime, seconds));
  }
  async function load() {
    const buffers = await Promise.all(names.map(async (n) => {
      const res = await fetch(`assets/score/${n}.mp3`);
      if (!res.ok) throw new Error(n);
      return ctx.decodeAudioData(await res.arrayBuffer());
    }));
    const start = ctx.currentTime + 0.05;
    gains = buffers.map((buffer) => {
      const src = ctx.createBufferSource(); const g = ctx.createGain();
      Object.assign(src, { buffer, loop: true, loopStart: LEAD, loopEnd: LEAD + LOOP });
      g.gain.value = 0;
      src.connect(g).connect(master); src.start(start, LEAD);
      return g;
    });
  }
  function show() { btn.textContent = on ? 'Sound off' : 'Sound on'; btn.setAttribute('aria-pressed', String(on)); }
  function wake() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = 0;
      const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -8; limit.ratio.value = 8;
      master.connect(limit).connect(ctx.destination);
    }
    ctx.resume();
    master.gain.setTargetAtTime(on ? 0.8 : 0, ctx.currentTime, on ? 0.1 : 0.25);
  }
  function endOpening(seconds) {
    if (!opening) return;
    const { src, gain } = opening; opening = null;
    gain.gain.setTargetAtTime(0, ctx.currentTime, seconds / 3); src.stop(ctx.currentTime + seconds * 2);
    mix(seconds / 2);
  }
  async function turn(value) {
    on = value; show(); wake();
    if (!on) { endOpening(0.3); return; }
    try { loading = loading || load(); await loading; mix(0.4); } catch {
      loading = null; on = false; show(); say('The score did not load. Try again.');
    }
  }
  btn.addEventListener('click', () => turn(!on));

  /* the opening again, this time with its sound: picture and music start on the same moment */
  $('replay').addEventListener('click', async (e) => {
    const b = e.currentTarget; b.disabled = true;
    on = true; wake(); endOpening(0.05);
    try {
      const res = await fetch('assets/score/opening.mp3');
      if (!res.ok) throw new Error('opening');
      const buffer = await ctx.decodeAudioData(await res.arrayBuffer());
      const src = ctx.createBufferSource(); const gain = ctx.createGain();
      src.buffer = buffer; src.connect(gain).connect(master);
      opening = { src, gain }; mix(0.05);
      window.scrollTo({ top: 0, behavior: 'instant' });
      if (film.replay) film.replay();
      src.start();
      src.onended = () => { if (opening && opening.src === src) { opening = null; mix(1.6); } };
      turn(true);
    } catch { on = false; show(); say('The score did not load. Try again.'); }
    b.disabled = false;
  });
  show();
  document.addEventListener('visibilitychange', () => { if (ctx && on) { if (document.hidden) ctx.suspend(); else ctx.resume(); } });

  const spyScene = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { scene = e.target.id; if (scene !== 'home') endOpening(2.4); mix(); }
  }), { rootMargin: '-10% 0px -89% 0px' });
  Object.keys(mixes).forEach((id) => spyScene.observe($(id)));
}());
