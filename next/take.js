/* One camera, one take. The opening runs on time, everything after it runs on scroll. */
(function take() {
  const T = window.THREE;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ramp = (v, a, b) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.getElementById('stage');
  const gl = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  gl.outputEncoding = T.LinearEncoding;
  const scene = new T.Scene();
  const cam = new T.PerspectiveCamera(35, 1, 0.01, 60);

  /* ---------- polished letters: each pixel looks up what it would reflect, three soft boxes in a dark studio ---------- */
  const light = { boxes: { value: [0, 1, 2].map(() => new T.Vector4()) }, tint: { value: [0, 1, 2].map(() => new T.Color()) }, soft: { value: 0.5 }, base: { value: 0.3 } };
  const metal = (mirror) => new T.ShaderMaterial({
    side: T.DoubleSide, transparent: mirror, uniforms: { ...light, mirror: { value: mirror ? 1 : 0 } },
    vertexShader: 'varying vec3 P,N;void main(){P=position;N=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 P,N;uniform vec4 boxes[3];uniform vec3 tint[3];uniform float soft,mirror,base;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      void main(){vec3 C=cameraPosition;if(mirror>.5)C.y=-C.y;vec3 V=normalize(P-C);vec3 M=normalize(N);if(dot(M,V)>0.)M=-M;
        M=normalize(M+vec3(n(P.xy*vec2(9.,260.))-.5,n(P.xy*vec2(7.,230.)+9.)-.5,0.)*.035);
        vec3 R=reflect(V,M);vec3 c=vec3(.006,.0055,.005);float F=.5+.5*pow(clamp(1.-abs(dot(V,M)),0.,1.),4.);vec3 L=normalize(vec3(boxes[0].xy,3.)-P);c+=tint[0]*base*(.12+.88*pow(max(dot(M,L),0.),1.6));
        for(int i=0;i<3;i++){float t=(7.-P.z)/max(R.z,.02);vec2 q=P.xy+R.xy*t-boxes[i].xy;vec2 e=abs(q)-boxes[i].zw;float d=length(max(e,0.))+min(max(e.x,e.y),0.);
          c+=tint[i]*F*(smoothstep(soft*2.,-soft*2.,d)+.05*exp(-max(d,0.)*.22))*step(.02,R.z);}
        float a=1.;if(mirror>.5)a=.13*exp(-P.y*4.);gl_FragColor=vec4(clamp(c,0.,8.),a);}`,
  });
  const shapeOf = (ch) => {
    const path = new T.ShapePath();
    LETTERS[ch].d.forEach(([op, ...a]) => {
      if (op === 'M') path.moveTo(...a); else if (op === 'L') path.lineTo(...a); else if (op === 'Q') path.quadraticCurveTo(...a);
    });
    return path.toShapes(false);
  };
  const cache = {};
  const geo = (ch) => cache[ch] || (cache[ch] = new T.ExtrudeGeometry(shapeOf(ch), { depth: 0.2, bevelThickness: 0.035, bevelSize: 0.012, bevelOffset: -0.012, bevelSegments: 5, curveSegments: 14 }));
  const name = new T.Group(); const wet = new T.Group(); scene.add(name, wet); wet.scale.y = -1; wet.position.y = -0.05;
  const M1 = metal(false); const M2 = metal(true);
  let spots = {}; let wide = {};
  function setName(tall) {
    [name, wet].forEach((g) => { g.children.forEach((m) => m.geometry.dispose()); g.clear(); });
    const rows = tall ? ['ARSLAN', 'KHAN'] : ['ARSLAN KHAN'];
    spots = {}; let seen = 0;
    rows.forEach((row, r) => {
      const width = [...row].reduce((w, c) => w + (c === ' ' ? 0.32 : LETTERS[c].w - 0.03), 0);
      let x = -width / 2; const y = tall ? (1 - r) * 0.86 : 0;
      [...row].forEach((c) => {
        if (c === ' ') { x += 0.32; return; }
        const g = geo(c).clone().translate(x, y, 0);
        name.add(new T.Mesh(g, M1)); wet.add(new T.Mesh(g, M2));
        seen += 1; spots[`${c}${seen}`] = { x: x + LETTERS[c].w / 2, y };
        x += LETTERS[c].w - 0.03;
      });
      wide.w = Math.max(r ? wide.w : 0, width);
    });
    wide.h = tall ? 1.6 : 0.7;
  }

  /* ---------- the real screens, as lit glass standing in the same dark room ---------- */
  const load = (f) => { const t = new T.TextureLoader().load(`shots/${f}.webp`); t.anisotropy = 8; return t; };
  const screens = [];
  function screen(file, w, h, x, y, z, turn) {
    const make = (mirror) => {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.ShaderMaterial({
        transparent: true, uniforms: { map: { value: load(file) }, on: { value: 0 }, size: { value: new T.Vector2(w, h) }, mirror: { value: mirror } },
        vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec2 u;uniform sampler2D map;uniform float on,mirror;uniform vec2 size;
          void main(){vec2 p=(u-.5)*size;float r=.07;vec2 e=abs(p)-size*.5+r;float d=length(max(e,0.))-r+min(max(e.x,e.y),0.);float a=smoothstep(.006,-.006,d);
          vec3 c=pow(texture2D(map,u).rgb,vec3(2.2))*on;float edge=smoothstep(.016,.0,abs(d+.008));c+=vec3(.9,.75,.55)*edge*.35*on;
          if(mirror>.5)a*=.3*pow(1.-u.y,3.);gl_FragColor=vec4(c,a);}`,
      }));
      if (mirror) m.scale.y = -1;
      return m;
    };
    const g = new T.Group(); const a = make(0); const b = make(1); a.position.y = y; b.position.y = -y;
    g.add(a, b); g.position.set(x, 0, z); g.rotation.y = turn; scene.add(g);
    const s = { g, set on(v) { a.material.uniforms.on.value = v; b.material.uniforms.on.value = v; g.visible = v > 0.002; } };
    screens.push(s); return s;
  }
  const mind = screen('mindstage', 4.8, 2.56, 0, 1.4, -11, 0);
  const BIO = 40;
  const phones = [screen('bio2', 1.18, 2.57, BIO - 1.42, 1.4, -0.5, 0.42), screen('bio1', 1.18, 2.57, BIO, 1.4, 0, 0), screen('bio3', 1.18, 2.57, BIO + 1.42, 1.4, -0.5, -0.42)];

  /* two small lights for the quiet moments */
  const dotTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.18, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
  const dot = (colour) => { const s = new T.Sprite(new T.SpriteMaterial({ map: dotTex, color: colour, transparent: true, blending: T.AdditiveBlending, depthTest: false })); s.visible = false; scene.add(s); return s; };
  const gold = dot('#ffc27a'); const blue = dot('#7fb0ff');

  /* ---------- the lens: motion blur, focus, bloom, grain ---------- */
  const target = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter });
  const lens = new T.ShaderMaterial({
    uniforms: { t: { value: target.texture }, pan: { value: new T.Vector2() }, rush: { value: 0 }, blur: { value: 0 }, fade: { value: 1 }, flare: { value: 0 }, ar: { value: 1 }, time: { value: 0 }, mid: { value: new T.Vector2(0.5, 0.5) } },
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 u;uniform sampler2D t;uniform vec2 pan,mid;uniform float rush,blur,fade,flare,ar,time;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+time)*43758.5453);}
      void main(){vec3 c=vec3(0.);float j=h(u*917.);
        if(blur>.0005){for(int i=0;i<40;i++){float k=(float(i)+.5)/40.;float a=float(i)*2.39996+j*6.283;vec2 o=vec2(cos(a),sin(a)*ar)*sqrt(k)*blur;vec3 s=texture2DLodEXT(t,u+o,3.).rgb;c+=s*(1.+2.*dot(s,vec3(.33)));}c/=40.*1.25;}
        else{for(int i=0;i<20;i++){float k=(float(i)+j)/20.-.5;vec2 q=u+pan*k;q=mid+(q-mid)*(1.-rush*(k+.5));c+=texture2DLodEXT(t,q,0.).rgb;}c/=20.;}
        vec3 b=vec3(0.);for(int i=3;i<7;i++)b+=texture2DLodEXT(t,u,float(i)).rgb;b*=.25;c+=b*b/(b+.6)*.55;
        vec3 s=vec3(0.);for(int i=-9;i<=9;i++)s+=max(texture2DLodEXT(t,u+vec2((float(i)+j-.5)*.035,0.),4.).rgb-.25,0.)*(1.-abs(float(i))/10.);c+=s*vec3(1.,.72,.45)*flare*.12;
        c*=1.-.5*pow(length((u-.5)*vec2(1.,.85))*1.25,2.6);c*=fade;c=c/(1.+c*.35)*1.2;c=pow(max(c,0.),vec3(1./2.2));c+=(h(u*vec2(1311.,771.))-.5)*.022;gl_FragColor=vec4(c,1.);}`,
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), lens); const post = new T.Scene(); post.add(quad); const flat = new T.Camera();

  let tall = null;
  function resize() {
    const w = innerWidth; const h = innerHeight; const k = Math.min(devicePixelRatio || 1, w * h > 9e5 ? 1.25 : 2);
    gl.setPixelRatio(k); gl.setSize(w, h, false); target.setSize(Math.round(w * k), Math.round(h * k));
    cam.aspect = w / h; lens.uniforms.ar.value = w / h;
    if (tall !== (w / h < 1)) { tall = w / h < 1; setName(tall); mind.g.position.set(spots.A5.x, spots.A5.y - 1.03, -11); }
  }

  /* ---------- camera ---------- */
  const v = (x, y, z) => new T.Vector3(x, y, z);
  function look(pos, at, fov = 35, roll = 0) { cam.position.copy(pos); cam.up.set(Math.sin(roll), Math.cos(roll), 0); cam.fov = fov; cam.lookAt(at); cam.updateProjectionMatrix(); }
  function box(i, x, y, w, h, colour, power) { light.boxes.value[i].set(x, y, w, h); light.tint.value[i].set(colour).multiplyScalar(power); }
  const reset = () => { [0, 1, 2].forEach((i) => box(i, 0, 0, 0.1, 0.1, '#000', 0)); Object.assign(lens.uniforms.pan.value, { x: 0, y: 0 }); lens.uniforms.rush.value = 0; lens.uniforms.blur.value = 0; lens.uniforms.flare.value = 0; lens.uniforms.fade.value = 1; lens.uniforms.mid.value.set(0.5, 0.5); screens.forEach((s) => { s.on = 0; }); gold.visible = blue.visible = false; light.soft.value = 0.5; light.base.value = 0.055; };

  /* the opening: glimpses, silence, one small light, then the whole name */
  const HIT = 6;
  const glimpses = [
    { a: 0.7, b: 1.95, at: 'A1', p: [0.55, 0.12, 0.95], q: [0.28, 0.2, 0.75], l: [-0.08, 0.36, 0.1], x: [-6, 5], c: '#ffbf78' },
    { a: 2.2, b: 3.2, at: 'S3', p: [-0.75, 0.75, 0.8], q: [-0.45, 0.62, 0.7], l: [0.05, 0.42, 0.1], x: [6, -6], c: '#ffe3bd' },
    { a: 3.42, b: 4.05, at: 'K7', p: [0.3, -0.02, 0.72], q: [0.62, 0.04, 0.72], l: [0, 0.42, 0.1], x: [-5, 6], c: '#ff9d5c' },
    { a: 4.2, b: 4.6, at: 'N10', p: [-0.4, 0.95, 0.6], q: [-0.2, 0.9, 0.55], l: [0.1, 0.4, 0.1], x: [6, -3], c: '#ffd9a6' },
    { a: 4.72, b: 5.0, at: 'H8', p: [0.1, 0.36, 0.62], q: [0.1, 0.36, 0.5], l: [0.05, 0.36, 0], x: [-3, 4], c: '#ffffff' },
  ];
  const home = () => { const t = Math.tan((35 * Math.PI) / 360); const d = Math.max((wide.w * (tall ? 1.14 : 1.16)) / (2 * t * cam.aspect), 3); return v(0, tall ? wide.h * 0.32 : 0.62, d); };
  const homeAt = () => v(0, tall ? wide.h * 0.36 : 0.12, 0);

  function opening(t) {
    reset(); name.visible = wet.visible = true;
    const g = glimpses.find((s) => t >= s.a && t < s.b);
    if (g) {
      const k = (t - g.a) / (g.b - g.a); const o = spots[g.at]; const mixp = (i) => lerp(g.p[i], g.q[i], k);
      look(v(o.x + mixp(0), o.y + mixp(1), mixp(2)), v(o.x + g.l[0], o.y + g.l[1], g.l[2]), 38, 0.12 * Math.sign(g.p[0]));
      box(0, o.x + lerp(g.x[0], g.x[1], k), 1.5, 0.7, 6, g.c, 1.5);
      box(1, o.x - lerp(g.x[0], g.x[1], k) * 0.7, 5, 5, 0.25, '#5f86c9', 0.35);
      lens.uniforms.fade.value = Math.min(1, (t - g.a) / 0.12) * Math.min(1, (g.b - t) / 0.05); lens.uniforms.flare.value = 0.5;
      return;
    }
    look(home(), homeAt());
    if (t < HIT) {
      if (t > 5.15) { const k = (t - 5.15) / (HIT - 5.15); gold.visible = true; gold.position.set(lerp(-0.25, 0.12, k), 0.5, 1); gold.scale.setScalar(0.22 * Math.sin(k * Math.PI) ** 0.6); } else lens.uniforms.fade.value = 0;
      return;
    }
    settle((t - HIT));
  }
  /* full name: hard hit, then the light keeps drifting */
  function settle(k) {
    const hit = Math.exp(-k * 2.6); const h = home();
    look(v(Math.sin(k * 0.25) * 0.35, h.y, h.z * (1 - 0.035 * hit)), homeAt());
    const sweep = Math.sin(k * 0.32 - 0.9) * 7;
    box(0, sweep, 0.4, 3.2, 3.4, '#ffc78a', 0.85 + hit * 1.5);
    box(1, sweep - 9, 2, 1.1, 7, '#fff1dc', 0.8 + hit); box(2, sweep + 10, 3, 1.4, 6, '#6d97df', 0.55);
    light.soft.value = 1.6; light.base.value = 0.3; lens.uniforms.flare.value = 0.5 + hit * 2.2; lens.uniforms.rush.value = hit * 0.05;
  }

  /* everything below the opening: s counts screens scrolled */
  function rest(s, k) {
    const hole = v(spots.A5.x, spots.A5.y + 0.37, 0.1); const far = Math.max(1, 1.78 / cam.aspect);
    name.visible = wet.visible = s < 1.12;
    if (s < 1.12) { /* through the letter A, towards the light behind it */
      settle(k); const h = cam.position.clone(); const e = clamp(s / 1.12); const z = e ** 2.6; const side = ramp(e, 0, 0.72);
      const p = v(lerp(h.x, hole.x, side), lerp(h.y, hole.y, side), lerp(h.z, -1.6, z));
      const a = homeAt(); const ahead = v(hole.x, hole.y, -11); look(p, v(lerp(a.x, ahead.x, side), lerp(a.y, ahead.y, side), lerp(a.z, ahead.z, side)), 35);
      const near = ramp(e, 0.62, 0.86) * (1 - ramp(e, 0.93, 1)); lens.uniforms.rush.value = near * 0.22;
      const c = hole.clone().project(cam); if (p.z > 0.3) lens.uniforms.mid.value.set(c.x / 2 + 0.5, c.y / 2 + 0.5);
      mind.on = ramp(e, 0.6, 0.9) * 1.7;
    } else if (s < 2.78) { /* long smooth dolly around the first screen */
      reset(); const e = clamp((s - 1.12) / 1.5); const g = 1 - (1 - e) ** 3; const w = ramp(s, 2.52, 2.78);
      const d = tall ? 14.6 : 7.8 * far; const angle = lerp(0, -0.42, Math.sin(clamp(e * 1.25) * Math.PI * 0.75));
      const c = v(hole.x, hole.y, -11); const end = v(c.x + Math.sin(angle) * d, c.y + 0.15, c.z + Math.cos(angle) * d);
      const p = v(hole.x, hole.y, -1.6).lerp(end, g); const aside = tall ? v(0, -1.35, 0) : v(-1.6 * far, 0, 0);
      look(p, v(hole.x, hole.y, -11).lerp(c.clone().add(aside), ramp(e, 0, 0.55)), 35);
      cam.rotateY(-w * w * 0.45); lens.uniforms.pan.value.x = w * w * 0.75; mind.on = 1.5;
    } else if (s < 4.9) { /* the whip lands on the next product: same blur, same speed, new place */
      reset(); const w = 1 - ramp(s, 2.78, 3.05); const e = clamp((s - 2.78) / 1.9); const d = tall ? 14.4 : 7.5 * far;
      const angle = lerp(0.34, -0.12, 1 - (1 - e) ** 2); const c = v(BIO, 1.4, 0); const aside = tall ? v(0, -1.55, 0) : v(-1.7 * far, 0, 0);
      look(v(c.x + Math.sin(angle) * d, 1.5, Math.cos(angle) * d), c.clone().add(aside), 35);
      cam.rotateY(w * w * 0.45); lens.uniforms.pan.value.x = w * w * 0.75;
      const f = ramp(s, 4.15, 4.9); lens.uniforms.blur.value = f * 0.09; phones.forEach((q) => { q.on = 0.46 * (1 - f * 0.9); });
      quiet(f, k, s);
    } else { reset(); const d = tall ? 14.4 : 7.5 * far; look(v(BIO + Math.sin(-0.12) * d, 1.5, Math.cos(-0.12) * d), v(BIO - (tall ? 0 : 1.7 * far), tall ? -0.15 : 1.4, 0)); lens.uniforms.blur.value = 0.09; phones.forEach((q) => { q.on = 0.046 * (1 - ramp(s, 4.9, 5.2)); }); quiet(1 - ramp(s, 5.5, 5.75), k, s); }
  }
  /* rack focus: the work melts away and two lights drift closer */
  function quiet(f, k, s) {
    if (f <= 0) return; const gap = lerp(2.6, 0.5, ramp(s, 4.3, 5.5)); const dir = cam.getWorldDirection(v(0, 0, 0)); const right = v(0, 1, 0).cross(dir).normalize(); const mid = cam.position.clone().addScaledVector(dir, 6);
    [[gold, 1], [blue, -1]].forEach(([q, m]) => { q.visible = true; q.position.copy(mid).addScaledVector(right, m * gap * (tall ? 0.45 : 1)); q.position.y += -1.25 + Math.sin(k * 0.6 + m) * 0.08; q.scale.setScalar(0.5 * f); q.material.opacity = f; });
  }

  /* ---------- clock ---------- */
  const panels = [...document.querySelectorAll('.panel')].map((el) => { const [a, b] = el.dataset.on.split(' ').map(Number); return { el, a, b }; });
  function frame(t, s) {
    lens.uniforms.time.value = t % 10;
    if (s < 0.004 && t < HIT + 60) opening(t); else rest(s, Math.max(0, t - HIT));
    panels.forEach(({ el, a, b }, i) => {
      let o = ramp(s, a, a + 0.16) * (1 - ramp(s, b - 0.12, b)); if (!i) o = (1 - ramp(s, 0.05, b)) * (s > 0.004 ? 1 : ramp(t, HIT + 0.7, HIT + 1.7));
      el.style.opacity = o; el.style.visibility = o > 0.01 ? 'visible' : 'hidden'; if (i) el.style.transform = `translateY(${(1 - ramp(s, a, a + 0.3)) * 26}px)`;
    });
    gl.setRenderTarget(target); gl.render(scene, cam); gl.setRenderTarget(null); gl.render(post, flat);
  }
  resize(); addEventListener('resize', resize);
  window.takeFrame = frame;
  if (location.hash === '#film') return; /* stepped frame by frame when recording */

  let zero = performance.now(); let s = scrollY / innerHeight;
  if (still || s > 0.05) zero -= HIT * 1000 + 3000;
  const skip = () => { const t = (performance.now() - zero) / 1000; if (t < HIT) { zero = performance.now() - HIT * 1000; if (sound) sound.currentTime = HIT; } };
  let sound = null;
  ['wheel', 'touchmove', 'keydown'].forEach((e) => addEventListener(e, skip, { passive: true }));
  document.getElementById('replay').addEventListener('click', () => {
    scrollTo(0, 0); s = 0; if (!sound) sound = new Audio('opening.mp3'); sound.currentTime = 0;
    sound.play().catch(() => {}); zero = performance.now();
  });
  (function loop() {
    const aim = scrollY / innerHeight; s = still ? aim : s + (aim - s) * 0.09; if (Math.abs(aim - s) < 0.0005) s = aim;
    if (!document.hidden) frame(still ? HIT + 3 : (performance.now() - zero) / 1000, s);
    requestAnimationFrame(loop);
  }());
}());
