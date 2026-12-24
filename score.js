/* The score. The opening has its own take (assets/score/opening.py): the arrival, then a long climb.
   After it, five loops on one clock (assets/score/score.py) are mixed by scene.
   Sound is on by default. Browsers keep a page silent until the first click, tap or key,
   so that is when it starts. Mute is remembered. */
(function score() {
  const btn = $('sound'); const cue = $('cue');
  const LOOP = 53.3333; const LEAD = 0.5; /* the files carry half a second of wrapped audio on each side */
  /* scene: [ground, tune, drive, crowd, organ] */
  const mixes = {
    home: [0.7, 0, 0, 0, 1.1], mindstage: [0.9, 1, 0, 0, 0], biomantra: [1, 0.45, 0, 0, 0.25], yatra: [0.8, 0.9, 0.6, 0, 0],
    proof: [0.3, 0, 1.3, 0, 0.3], about: [0.9, 0.3, 0, 0, 0.55], skills: [0.6, 0, 0, 0, 1.2], education: [0.7, 0.3, 0.8, 0, 1.3], contact: [0.3, 0, 0, 1.1, 0.5],
  };
  const names = ['ground', 'tune', 'drive', 'crowd', 'organ'];
  let ctx; let master; let gains; let scene = 'home'; let loading; let opening; let take;
  let on = true;
  try { on = localStorage.getItem('sound') !== 'off'; } catch { /* storage blocked: sound stays on */ }

  const fetchBytes = async (n) => { const res = await fetch(`assets/score/${n}.mp3`); if (!res.ok) throw new Error(n); return res.arrayBuffer(); };
  const live = () => ctx && ctx.state === 'running';
  function mix(seconds = 1.6) {
    if (gains) gains.forEach((g, i) => g.gain.setTargetAtTime(opening ? 0 : mixes[scene][i], ctx.currentTime, seconds));
  }
  async function load() {
    const buffers = await Promise.all(names.map(async (n) => ctx.decodeAudioData(await fetchBytes(n))));
    const start = ctx.currentTime + 0.05;
    gains = buffers.map((buffer) => {
      const src = ctx.createBufferSource(); const g = ctx.createGain();
      Object.assign(src, { buffer, loop: true, loopStart: LEAD, loopEnd: LEAD + LOOP });
      g.gain.value = 0;
      src.connect(g).connect(master); src.start(start, LEAD);
      return g;
    });
    mix(0.4);
  }
  function show() {
    btn.lastElementChild.textContent = on ? 'Mute' : 'Unmute';
    btn.setAttribute('aria-label', on ? 'Mute the score' : 'Unmute the score');
    btn.classList.toggle('off', !on);
    btn.classList.toggle('playing', Boolean(on && live()));
    if (!on || live()) cue.hidden = true;
  }
  function wake() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = 0;
      const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -8; limit.ratio.value = 8;
      master.connect(limit).connect(ctx.destination);
      ctx.onstatechange = show;
    }
    master.gain.setTargetAtTime(on ? 0.8 : 0, ctx.currentTime, on ? 0.05 : 0.2);
    return ctx.resume();
  }
  function endOpening(seconds) {
    if (!opening) return;
    const { src, gain } = opening; opening = null;
    gain.gain.setTargetAtTime(0, ctx.currentTime, seconds / 3); src.stop(ctx.currentTime + seconds * 2);
    mix(seconds / 2);
  }
  const loops = () => { loading = loading || load().catch(() => { loading = null; }); return loading; };
  /* picture and music start together; without a picture the music joins after the impact */
  async function playOpening(withPicture) {
    take = take || fetchBytes('opening').then((b) => ctx.decodeAudioData(b)).catch(() => { take = null; });
    const buffer = await take;
    if (!buffer || !on) return;
    endOpening(0.05);
    const src = ctx.createBufferSource(); const gain = ctx.createGain();
    src.buffer = buffer; src.connect(gain).connect(master);
    opening = { src, gain }; mix(0.05);
    if (withPicture && film.replay) { film.replay(); src.start(); } else {
      const from = film.time && film.time() < film.HIT ? film.time() : 9.4;
      gain.gain.value = 0; gain.gain.setTargetAtTime(1, ctx.currentTime, 0.2); src.start(0, from);
    }
    src.onended = () => { if (opening && opening.src === src) { opening = null; mix(1.6); } };
  }
  const fail = () => { if (!take && !loading) say('The score did not load.'); };
  async function begin(withPicture) {
    if (scene === 'home' && scrollY < innerHeight) await playOpening(withPicture);
    await loops(); fail();
  }

  btn.addEventListener('click', async () => {
    on = !on; try { localStorage.setItem('sound', on ? 'on' : 'off'); } catch { /* not remembered, still switched */ }
    await wake(); show();
    if (on) { if (!gains && !opening) begin(false); } else endOpening(0.3);
  });
  $('replay').addEventListener('click', async () => {
    on = true; try { localStorage.setItem('sound', 'on'); } catch { /* same */ }
    await wake(); show();
    window.scrollTo({ top: 0, behavior: 'instant' });
    await playOpening(true); loops();
  });

  /* the first touch of the page turns the sound on. On empty space at the top it also starts the opening again, from silence */
  const first = async (e) => {
    if (!on) return;
    const t = e.target.closest ? e.target : document.body;
    if (t.closest('#sound, #replay')) { stop(); return; }
    const empty = e.type !== 'keydown' && !t.closest('a, button, input, [role=button]') && scrollY < 8;
    try { await wake(); } catch { return; }
    if (!live()) return;
    stop(); show(); begin(empty && film.time && film.time() < 60);
  };
  const kinds = ['pointerup', 'click', 'keydown'];
  function stop() { kinds.forEach((k) => removeEventListener(k, first, true)); }
  kinds.forEach((k) => addEventListener(k, first, true));
  show();
  if (on) {
    /* some browsers already trust the page and let it play at once */
    wake().then(() => { if (live() && !opening && !loading) { stop(); show(); begin(true); } }).catch(() => {});
    setTimeout(() => { if (on && !live() && scrollY < innerHeight) { cue.textContent = matchMedia('(pointer: coarse)').matches ? 'Tap anywhere for sound' : 'Click anywhere for sound'; cue.hidden = false; } }, 500);
  }
  document.addEventListener('visibilitychange', () => { if (ctx && on && (gains || opening)) { if (document.hidden) ctx.suspend(); else ctx.resume(); } });

  const spyScene = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { scene = e.target.id; if (scene !== 'home') { cue.hidden = true; endOpening(2.4); } mix(); }
  }), { rootMargin: '-10% 0px -89% 0px' });
  Object.keys(mixes).forEach((id) => spyScene.observe($(id)));
}());
