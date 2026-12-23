/* The sky behind the page.
   Vanta (three.js) draws the clouds at low resolution. A second pass reads that
   picture and adds what a sleeping mind adds: rain on glass, the moon, stars,
   haze, water. Colours follow the scroll. Sound is made here too, never on its own. */
const sky = { level: 0, ready: false };
/* one row per place: sky, cloud, cloud shadow, sunlight, glare, then
   lift (how far the horizon drops), rain, moon, stars, haze, water, brightness */
const SKIES = {
  night: {
    rain: ['#1d2f4c', '#8296b8', '#101b30', '#6f86b4', '#141c30', 0.06, 1, 0, 0, 0, 0, 0.92],
    moon: ['#0f1e38', '#7489b0', '#0c1830', '#8fa5d0', '#1a2440', 0.34, 0, 1, 1, 0, 0, 0.92],
    ink: ['#0a1730', '#33466b', '#070f20', '#4a4a66', '#201a28', 0.12, 0, 0, 0.6, 0, 0, 0.72],
    haze: ['#2a2320', '#6b543f', '#1b1410', '#6e4a2c', '#2a1c12', 0, 0, 0, 0, 1, 0, 0.62],
    stars: ['#060d1f', '#1f2f52', '#050a16', '#2b3354', '#0c1020', 0.42, 0, 0, 1, 0, 0, 0.85],
    deep: ['#050a18', '#1a2645', '#04070f', '#26304f', '#080b16', 0.5, 0, 0, 1, 0, 0, 0.8],
    water: ['#0c3440', '#1f5a63', '#05202a', '#2d6a66', '#0b2a30', 0, 0, 0, 0, 0, 1, 0.66],
  },
  day: {
    rain: ['#86a9cd', '#a3acbd', '#8d9db8', '#8c6a50', '#7a4a34', 0.06, 0.8, 0, 0, 0, 0, 1],
    moon: ['#8fb3d6', '#a9b1c0', '#93a3bd', '#96714f', '#6a4232', 0.3, 0, 0.7, 0, 0, 0, 1],
    ink: ['#cfd8de', '#b0aeb0', '#b9b3b3', '#8a6a4e', '#7c5038', 0.12, 0, 0, 0, 0, 0, 1],
    haze: ['#cdc3b0', '#aea38f', '#a89a82', '#8a6a42', '#6a4a28', 0, 0, 0, 0, 1, 0, 1],
    stars: ['#b9cfe2', '#aeb6c1', '#b2bfd0', '#7a6654', '#4a3a34', 0.42, 0, 0, 0, 0, 0, 1],
    deep: ['#e3dccf', '#b4b0a8', '#c4bcae', '#80705c', '#54412e', 0.5, 0, 0, 0, 0, 0, 1],
    water: ['#a9cdd3', '#a3b4b6', '#97b7bb', '#6f8a78', '#2c4a42', 0, 0, 0, 0, 0, 1, 1],
  },
};

(function startSky() {
  if (awake || reduceMotion || (navigator.connection && navigator.connection.saveData)) return;
  const phone = Math.min(window.innerWidth, window.innerHeight) < 620;
  const glass = $('glass');
  const gl = glass.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return;
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const read = (set, d) => Object.fromEntries(Object.entries(set).map(([k, v]) => [k, [...v.slice(0, 5).flatMap(rgb), ...v.slice(5), d]]));
  const tables = { night: read(SKIES.night, 0), day: read(SKIES.day, 1) };
  const table = () => (root.classList.contains('day') ? tables.day : tables.night);
  const now = [...table().rain];

  const VERT = 'attribute vec2 p;varying vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const FRAG = `precision highp float;varying vec2 uv;uniform sampler2D c,m;uniform vec2 r;uniform float t,rain,moon,star,haze,water,dim,day,lift,flash;uniform vec3 sk,mp;
float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
vec3 drops(vec2 u,float s,float T){vec2 a=vec2(2.,1.);vec2 st=u*s*a;st.x+=.5;float col=floor(st.x);st.y+=T*.22+h(vec2(col,7.))*9.;vec2 id=floor(st);vec2 g=fract(st)-.5;float n=h(id);float tt=T*(.7+.4*n)+n*6.283;
 float w=u.y*9.;float x=(n-.5)*.8;x+=(.4-abs(x))*sin(3.*w)*pow(sin(w),6.)*.45;float y=-sin(tt+sin(tt+sin(tt)*.5))*.45;y-=(g.x-x)*(g.x-x);
 vec2 dp=(g-vec2(x,y))/a;float d=smoothstep(.052,.026,length(dp));vec2 tp=(g-vec2(x,T*.22))/a;tp.y=(fract(tp.y*8.)-.5)/8.;float tr=smoothstep(.026,.008,length(tp));float f=smoothstep(-.05,.05,dp.y)*smoothstep(.5,y,g.y);
 float keep=step(.25,h(id+3.));return vec3((d*dp+tr*f*tp)*keep,f*keep*smoothstep(.05,.03,abs(dp.x))+d*keep);}
vec2 beads(vec2 u){vec2 st=u*34.;vec2 id=floor(st);vec2 g=fract(st)-.5;float n=h(id);vec2 o=(vec2(n,fract(n*37.))-.5)*.6;float R=.10+.20*fract(n*91.);return (g-o)*smoothstep(R,R*.55,length(g-o))*step(.62,n)*.03;}
float caus(vec2 p){float v=0.;mat2 R=mat2(.8,-.6,.6,.8);float s=1.;for(int i=0;i<4;i++){p=R*p*1.35+vec2(t*.10,t*.07);p+=.55*sin(p.yx*1.3+t*.35);v+=abs(sin(p.x)+cos(p.y))*s;s*=.72;}return pow(clamp(1.-v*.42,0.,1.),3.);}
void main(){vec2 a=vec2(r.x/r.y,1.);vec2 u=uv*a;vec2 q=uv;float clear=0.,spec=0.;
 if(rain>.01){vec3 A=drops(u,3.2,t);vec3 B=drops(u*1.75+7.5,3.2,t*.9);vec2 S=beads(u);vec2 o=A.xy+B.xy*.6+S;
  float ph=fract(t*.045);float ux=mp.z>.5?.5:.715;vec2 c0=vec2((ux+.012*sin(ph*21.)+.02)*a.x,.30+ph*.62);vec2 e=u-c0;float R=.011;float dd=smoothstep(R,R*.5,length(e*vec2(1.,.82)));o+=dd*e*1.4;float tl=smoothstep(.0045,.001,abs(e.x+.004*sin(u.y*40.)))*step(e.y,0.)*smoothstep(-.16,0.,e.y);
  q-=o*rain*vec2(9.,9.)/a*.9;clear=clamp(A.z+B.z*.6+tl+dd,0.,1.)*rain;spec=smoothstep(.006,.02,dot(o,vec2(-.6,.8)))*rain;}
 if(water>.01){q+=water*.02*vec2(sin(uv.y*13.+t*.8)+.6*sin(uv.y*27.-t),cos(uv.x*11.*a.x+t*.6));}
 q=clamp(q,.002,.998);vec3 C=texture2D(c,vec2(q.x,min(q.y+lift,.998))).rgb;C=mix(C,sk*1.05+.02,smoothstep(.9,1.1,q.y+lift));float lum=dot(C,vec3(.3,.6,.1));
 float open=1.-smoothstep(.05,.26,distance(C,sk+.02));open*=smoothstep(.62,.8,q.y+lift);
 if(star>.01){vec2 s=q*a*52.;vec2 id=floor(s);float n=h(id);vec2 g=fract(s)-.5-(vec2(fract(n*17.),fract(n*53.))-.5)*.7;float b=smoothstep(.09*fract(n*91.)+.035,0.,length(g))*step(.80,n);b*=.65+.35*sin(t*(1.+3.*fract(n*7.))+n*40.);C+=star*open*b*vec3(.95,.93,.85);}
 if(moon>.01){vec2 d=(q-mp.xy)*a;float L=length(d);float R=mp.z>.5?.13:.19;vec2 mu=d/(2.*R)+.5;vec4 M=texture2D(m,vec2(mu.x,1.-mu.y));float inn=smoothstep(R*.985,R*.965,L);float cov=mix(1.,.12,smoothstep(.0,.16,distance(C,sk*1.05+.02)-.05));vec3 mc=mix(M.rgb*(.35+.75*M.r)*1.12+vec3(.1,.095,.08),mix(C,vec3(1.),M.r*.8),day);C=mix(C,mc,inn*M.a*cov*mix(moon,.8*moon,day));C+=(1.-day)*moon*vec3(.62,.66,.8)*exp(-max(L-R,0.)*6.)*.34*(1.-inn);}
 C*=dim;
 if(haze>.01)C=mix(C,mix(vec3(.27,.2,.14),vec3(.86,.77,.62),day)*mix(.7+.5*uv.y,1.,day),haze*.75);
 if(water>.01){float k=caus(u*5.5)*smoothstep(-.1,1.,uv.y);C+=water*k*mix(vec3(.14,.27,.25),vec3(.16,.13,.1),day);C*=mix(1.,mix(.5+.55*uv.y,.92+.1*uv.y,day),water);}
 C+=flash*vec3(.45,.5,.66)*(.25+lum);
 if(rain>.01){C=mix(mix(C*.86+vec3(.035,.042,.055),C*.95+.03,day),C*1.04,clear);C+=spec*vec3(.34,.37,.42);}
 C+=(h(gl_FragCoord.xy+fract(t))-.5)*.018;gl_FragColor=vec4(C,1.);}`;
  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'p');
  gl.vertexAttribPointer(gl.getAttribLocation(prog, 'p'), 2, gl.FLOAT, false, 0, 0);
  const at = (n) => gl.getUniformLocation(prog, n);
  const U = Object.fromEntries(['c', 'm', 'r', 't', 'rain', 'moon', 'star', 'haze', 'water', 'dim', 'day', 'lift', 'flash', 'sk', 'mp'].map((n) => [n, at(n)]));
  const texture = (unit) => {
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  };
  texture(0); texture(1);
  gl.uniform1i(U.c, 0); gl.uniform1i(U.m, 1);
  const moon = new Image();
  moon.onload = () => { gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, moon); };
  moon.src = 'assets/dream/moon.webp';

  let stops = [];
  function measure() {
    const tall = window.matchMedia('(max-aspect-ratio: 1/1)').matches;
    const k = phone ? 1 : Math.min(1, 1400 / window.innerWidth);
    glass.width = Math.round(glass.clientWidth * k); glass.height = Math.round(glass.clientHeight * k);
    gl.viewport(0, 0, glass.width, glass.height);
    gl.uniform2f(U.r, glass.width, glass.height);
    gl.uniform3f(U.mp, tall ? 0.66 : 0.83, tall ? 0.52 : 0.66, tall ? 1 : 0);
    stops = [...document.querySelectorAll('[data-sky]')].map((el) => {
      const box = (el.parentElement.classList.contains('pin-spacer') ? el.parentElement : el).getBoundingClientRect();
      return { top: box.top + window.scrollY, height: box.height, look: el.dataset.sky };
    });
  }
  sky.measure = measure;
  /* hold each section's sky, then melt into the next one around the border */
  function mix() {
    const y = window.scrollY + window.innerHeight * 0.55;
    let i = 0;
    while (i < stops.length - 1 && y > stops[i + 1].top) i += 1;
    const melt = window.innerHeight * 0.42;
    const toNext = stops[i + 1] ? (y - (stops[i + 1].top - melt)) / (melt * 2) : 0;
    const fromLast = i ? (y - (stops[i].top - melt)) / (melt * 2) : 1;
    const t = table();
    let [a, b, f] = [stops[i].look, stops[i].look, 0];
    if (toNext > 0) { b = stops[i + 1].look; f = toNext; } else if (fromLast < 1) { a = stops[i - 1].look; f = fromLast; }
    f = f * f * (3 - 2 * f); a = t[a]; b = t[b];
    for (let k = 0; k < now.length; k += 1) now[k] += ((a[k] + (b[k] - a[k]) * f) - now[k]) * 0.16;
  }
  let flash = 0; let nextFlash = 9;
  function drawGlass(source, time) {
    if (time > nextFlash) { flash = 0.5; nextFlash = time + 14 + Math.random() * 14; }
    flash *= 0.965;
    gl.activeTexture(gl.TEXTURE0); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.uniform1f(U.t, time);
    gl.uniform3f(U.sk, now[0], now[1], now[2]);
    ['rain', 'moon', 'star', 'haze', 'water', 'dim'].forEach((n, i) => gl.uniform1f(U[n], n === 'haze' ? now[16 + i] * (window.smogLevel || 0) : now[16 + i]));
    gl.uniform1f(U.lift, now[15]); gl.uniform1f(U.day, now[22]);
    gl.uniform1f(U.flash, flash * now[16] * (1 - now[22]));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  const load = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  load('vendor/three.r134.min.js').then(() => load('vendor/vanta.clouds.min.js')).then(() => {
    measure();
    const fx = window.VANTA.CLOUDS({ el: '#clouds', THREE: window.THREE, mouseControls: false, touchControls: false, gyroControls: false, speed: 0.7, scale: 3.4, scaleMobile: 6 });
    const render = fx.renderer.render.bind(fx.renderer);
    const u = fx.uniforms;
    const colour = (name, k) => { const v = u[name].value; v.x = now[k]; v.y = now[k + 1]; v.z = now[k + 2]; v.r = now[k]; v.g = now[k + 1]; v.b = now[k + 2]; };
    let last = 0; let slow = 0; let frames = 0; let lite = false; let frozen = false; const t0 = performance.now();
    fx.renderer.render = (scene, camera) => {
      const time = performance.now();
      if (document.hidden || frozen) return;
      /* the paper sections are opaque, so there is nothing to draw behind them */
      if (stops.length && window.scrollY > stops[stops.length - 1].top) return;
      if (lite && time - last < 30) return;
      frames += 1; if (frames > 20 && time - last > (lite ? 60 : 26)) slow += 1; last = time;
      if (frames === 60) {
        if (lite && slow > 24) { frozen = true; glass.classList.remove('on'); return; }
        if (!lite && slow > 24) { lite = true; fx.options.scale *= 1.7; fx.options.scaleMobile *= 1.5; fx.resize(); }
        if (lite) { frames = 0; slow = 0; }
      }
      mix();
      ['skyColor', 'cloudColor', 'cloudShadowColor', 'sunlightColor', 'sunGlareColor'].forEach((n, i) => colour(n, i * 3));
      colour('sunColor', 9);
      u.iMouse.value.x = 0; u.iMouse.value.y = u.iResolution.value.y * 0.7;
      render(scene, camera);
      drawGlass(fx.renderer.domElement, (time - t0) / 1000 + 20);
      if (!sky.ready) { sky.ready = true; glass.classList.add('on'); }
    };
    window.addEventListener('resize', measure);
    window.addEventListener('load', measure);
    if (window.ScrollTrigger) ScrollTrigger.addEventListener('refresh', measure);
  }).catch(() => { /* no WebGL: the still picture behind the canvas stays */ });
}());

/* ---------- Rain on the fuselage, only when asked ---------- */
(function rainSound() {
  const btn = $('sound');
  let ctx; let gain; let on = false;
  function build() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    gain = ctx.createGain(); gain.gain.value = 0; gain.connect(ctx.destination);
    const len = ctx.sampleRate * 6;
    const noise = (fill) => { const b = ctx.createBuffer(1, len, ctx.sampleRate); fill(b.getChannelData(0)); const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.start(); return s; };
    const chain = (src, type, freq, q, vol) => { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = ctx.createGain(); g.gain.value = vol; src.connect(f).connect(g).connect(gain); return g; };
    const brown = noise((d) => { let v = 0; for (let i = 0; i < len; i += 1) { v = (v + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = v * 3.2; } });
    chain(brown, 'lowpass', 210, 0.4, 0.5);
    const white = noise((d) => { for (let i = 0; i < len; i += 1) d[i] = Math.random() * 2 - 1; });
    const wash = chain(white, 'bandpass', 2600, 0.5, 0.05);
    const taps = noise((d) => { for (let i = 0; i < len; i += 1) { if (Math.random() < 0.0011) { const a = 0.2 + Math.random() * 0.8; for (let k = 0; k < 260 && i + k < len; k += 1) d[i + k] += a * Math.exp(-k / 38) * Math.sin(k * (0.16 + a * 0.12)); } } });
    chain(taps, 'highpass', 500, 0.3, 0.13);
    const lfo = ctx.createOscillator(); const depth = ctx.createGain(); lfo.frequency.value = 0.07; depth.gain.value = 0.02; lfo.connect(depth).connect(wash.gain); lfo.start();
  }
  btn.addEventListener('click', () => {
    if (!ctx) build();
    on = !on;
    ctx.resume();
    gain.gain.cancelScheduledValues(ctx.currentTime);
    gain.gain.setTargetAtTime(on ? 0.8 : 0, ctx.currentTime, 0.5);
    btn.setAttribute('aria-pressed', String(on));
    btn.textContent = on ? 'Hush the rain' : 'Play the rain';
  });
  document.addEventListener('visibilitychange', () => { if (ctx && on) { if (document.hidden) ctx.suspend(); else ctx.resume(); } });
}());
