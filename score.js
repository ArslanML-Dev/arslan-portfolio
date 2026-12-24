/* The score: three loops on one clock (assets/score/score.py), mixed by scene.
   Nothing is downloaded or played until the button is pressed. */
(function score() {
  const btn = $('sound');
  const LOOP = 53.3333; const LEAD = 0.5; /* the files carry half a second of wrapped audio on each side */
  /* scene: [ground, tune, drive] */
  const mixes = {
    home: [0.9, 0.35, 0.9], mindstage: [0.9, 1, 0], biomantra: [1, 0.45, 0], yatra: [0.8, 0.9, 0.55],
    proof: [0.6, 0.2, 1.1], about: [0.9, 1, 0], credits: [0.8, 0.7, 0],
  };
  const names = ['ground', 'tune', 'drive'];
  let ctx; let master; let gains; let on = false; let scene = 'home'; let loading;

  function mix(seconds = 1.6) {
    if (gains) gains.forEach((g, i) => g.gain.setTargetAtTime(mixes[scene][i], ctx.currentTime, seconds));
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
  function show(text) { btn.textContent = text; btn.setAttribute('aria-pressed', String(on)); }
  function fade() { master.gain.setTargetAtTime(on ? 0.8 : 0, ctx.currentTime, on ? 0.6 : 0.25); }

  btn.addEventListener('click', async () => {
    on = !on;
    show(on ? 'Stop the score' : 'Play the score');
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = 0;
      const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -8; limit.ratio.value = 8;
      master.connect(limit).connect(ctx.destination);
    }
    ctx.resume();
    try {
      loading = loading || load();
      await loading;
      mix(0.4); fade();
    } catch {
      loading = null; on = false; show('Play the score'); say('The score did not load. Try again.');
    }
  });
  document.addEventListener('visibilitychange', () => { if (ctx && on) { if (document.hidden) ctx.suspend(); else ctx.resume(); } });

  const spyScene = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { scene = e.target.id; mix(); }
  }), { rootMargin: '-10% 0px -89% 0px' });
  Object.keys(mixes).forEach((id) => spyScene.observe($(id)));
}());
