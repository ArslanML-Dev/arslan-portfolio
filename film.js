/* The film behind the page. One camera, and a different way of filming each chapter:
   a light lands and a dark sun rises (home), stage lamps (MindStage), dust (Bio Mantra), an aerial dive (Yatranama),
   hard cuts (contests), stillness (about), an eclipse (credits), a night crowd (contact).
   The opening runs on time, everything after it runs on scroll. The page reads fine without this file. */
const film = { haze: 0.5, s: 0 };
(function take() {
  const T = window.THREE;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ramp = (v, a, b) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const still0 = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.getElementById('stage');
  let gl;
  try { gl = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); } catch { return; }
  if (!gl.capabilities.isWebGL2) return;
  document.documentElement.classList.add('film');
  gl.outputEncoding = T.LinearEncoding;
  const scene = new T.Scene();
  const cam = new T.PerspectiveCamera(35, 1, 0.02, 420);

  /* ---------- polished letters: each pixel looks up what it would reflect, three soft boxes in a dark studio ---------- */
  const light = { boxes: { value: [0, 1, 2].map(() => new T.Vector4()) }, tint: { value: [0, 1, 2].map(() => new T.Color()) }, soft: { value: 0.5 }, base: { value: 0.3 }, rim: { value: 0 }, ink: { value: 1 }, wave: { value: 99 }, land: { value: new T.Vector3() } };
  const metal = (mirror) => new T.ShaderMaterial({
    side: T.DoubleSide, transparent: mirror, uniforms: { ...light, mirror: { value: mirror ? 1 : 0 } },
    vertexShader: 'varying vec3 P,N;void main(){P=position;N=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 P,N;uniform vec4 boxes[3];uniform vec3 tint[3];uniform float soft,mirror,base,rim,wave,ink;uniform vec3 land;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      void main(){vec3 C=cameraPosition;if(mirror>.5)C.y=-C.y;vec3 V=normalize(P-C);vec3 M=normalize(N);if(dot(M,V)>0.)M=-M;
        M=normalize(M+vec3(n(P.xy*vec2(9.,260.))-.5,n(P.xy*vec2(7.,230.)+9.)-.5,0.)*.035);
        vec3 R=reflect(V,M);vec3 c=vec3(.006,.0055,.005);float F=.5+.5*pow(clamp(1.-abs(dot(V,M)),0.,1.),4.);vec3 L=normalize(vec3(boxes[0].xy,3.)-P);c+=vec3(1.,.72,.46)*rim*pow(clamp(1.-abs(dot(V,M)),0.,1.),2.2);c+=tint[0]*base*(.12+.88*pow(max(dot(M,L),0.),1.6));
        for(int i=0;i<3;i++){float t=(7.-P.z)/max(R.z,.02);vec2 q=P.xy+R.xy*t-boxes[i].xy;vec2 e=abs(q)-boxes[i].zw;float d=length(max(e,0.))+min(max(e.x,e.y),0.);
          c+=tint[i]*F*(smoothstep(soft*2.,-soft*2.,d)+.05*exp(-max(d,0.)*.22))*step(.02,R.z);}
        c*=ink;float lit=smoothstep(wave,wave-1.6,distance(P,land));c=c*lit+vec3(1.,.8,.5)*exp(-pow((distance(P,land)-wave+.5)*2.2,2.))*step(wave,20.)*.9;float a=1.;if(mirror>.5)a=.13*exp(-P.y*4.)*lit;gl_FragColor=vec4(clamp(c,0.,8.),a);}`,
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

  /* ---------- the air: light breaking through haze, never a picture of a place ---------- */
  const NOISE = `float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}`;
  const air = {
    clock: { value: 0 }, wave: light.wave, land: light.land, amount: { value: 0 }, smog: { value: 0 }, paper: { value: 0 }, sun: { value: new T.Vector3(0, 0.05, -1) }, shade: { value: 0 }, portrait: { value: 0 }, ecl: { value: new T.Vector4(0, 0, 1, 0) }, disc: { value: 0 }, spin: { value: 0 }, asp: { value: 1 },
    high: { value: new T.Color('#1d3558').convertSRGBToLinear() }, low: { value: new T.Color('#e39a6c').convertSRGBToLinear() }, core: { value: new T.Color('#ffdca6').convertSRGBToLinear() },
    fwd: { value: new T.Vector3() }, side: { value: new T.Vector3() }, rise: { value: new T.Vector3() },
  };
  const sky = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
    depthTest: false, depthWrite: false, uniforms: air,
    vertexShader: 'uniform vec3 fwd,side,rise;varying vec3 D;varying vec2 S;void main(){S=position.xy;D=fwd+side*S.x+rise*S.y;gl_Position=vec4(S,1.,1.);}',
    fragmentShader: `varying vec3 D;varying vec2 S;uniform vec3 sun,high,low,core;uniform float clock,amount,shade,portrait,wave,smog,paper,disc,spin,asp;uniform vec4 ecl;uniform vec3 land;${NOISE}
      void main(){vec3 d=normalize(D);float up=d.y;vec2 q=vec2(atan(d.x,-d.z)*2.4,up*7.);q.x+=clock*.012;
        float f=fbm(q+1.6*fbm(q*.7+clock*.018));float g=max(dot(d,normalize(sun)),0.);
        vec3 c=mix(low*.42,high,smoothstep(-.04,.2,up+(f-.5)*.34));
        c+=low*pow(g,22.)*(.1+1.2*f)*.75+core*pow(g,170.)*(.5+.9*f);
        c+=mix(low,core,.4)*smoothstep(.5,.85,f)*pow(g,5.)*.3;
        c=mix(c,mix(high*.35,low*.55,f*f*1.2),smoothstep(.02,-.16,up)*.85);
        float dark=portrait>.5?smoothstep(.35,-.55,S.y):smoothstep(.25,-.75,S.x);c=mix(c,vec3(.34,.27,.18)*(.55+.7*f)*mix(1.,1.5,paper),smog*.93);c=mix(c*(1.-.8*shade*dark),mix(c,vec3(.86,.83,.76),.72*shade*dark),paper);
        vec3 o=normalize(land-cameraPosition);c*=smoothstep(wave*.2,wave*.2-.45,distance(d.xy,o.xy));c*=amount;
        if(ecl.w>.001){vec2 e=vec2(S.x*asp,S.y)-ecl.xy;float r=length(e);vec2 w=e/max(r,1e-4);float x=r-ecl.z;float a=smoothstep(-.005,.005,x);
          float s1=fbm(w*2.4+vec2(r*.5-clock*.06,clock*.03)),s2=fbm(w*8.+vec2(clock*.03,-r*2.));float bead=pow(max(dot(w,vec2(cos(spin),sin(spin))),0.),14.);
          float g2=a*(exp(-x*2.6)*1.5*s1*s1+exp(-x*13.)*(.25+.6*s2))+exp(-abs(x)*75.)*(.5+1.8*bead)+bead*exp(-abs(x)*7.)*.9;g2*=ecl.w*(1.-.8*min(1.,shade*1.5)*dark);
          c=mix(c,mix(vec3(.0012,.0016,.003),vec3(.66,.645,.6),paper),(1.-a)*disc);
          c=mix(c+mix(vec3(.86,.4,.13),vec3(1.,.84,.58),clamp(g2*.7,0.,1.))*g2,mix(c,vec3(.98,.6,.24),clamp(g2*.62,0.,.9)),paper);}
        gl_FragColor=vec4(c,1.);}`,
  }));
  sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
  const veils = [];
  function veil(x, y, z, w, tallness, power, seed) {
    const m = new T.Mesh(new T.PlaneGeometry(w, tallness), new T.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { ...air, power: { value: power }, seed: { value: seed } },
      vertexShader: 'varying vec2 u;varying vec3 W;void main(){u=uv;vec4 w=modelMatrix*vec4(position,1.);W=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `varying vec2 u;varying vec3 W;uniform vec3 low,core;uniform float clock,amount,power,seed,wave;uniform vec3 land;${NOISE}
        void main(){vec2 q=vec2(W.x*.55+clock*.05*(1.+seed*.3)+seed*7.,W.y*1.3-clock*.02);float f=fbm(q+fbm(q*1.7));
          float a=smoothstep(.0,.35,u.y)*smoothstep(1.,.35,u.y+(f-.5)*.5)*smoothstep(.0,.15,u.x)*smoothstep(1.,.85,u.x);
          a*=smoothstep(wave,wave-3.,distance(W,land));a*=smoothstep(.3,.8,f)*power*amount*smoothstep(.15,1.6,distance(cameraPosition,W));gl_FragColor=vec4(mix(low,core,f*.7)*.8,clamp(a,0.,1.));}`,
    }));
    m.position.set(x, y, z); scene.add(m); veils.push(m); return m;
  }
  veil(0, -0.05, -1.4, 26, 2.2, 0.8, 1); veil(0, -0.2, 0.55, 22, 1.1, 0.9, 2);
  veil(40, -0.05, -1.6, 24, 1.8, 0.7, 3); veil(40, -0.15, 1, 20, 0.8, 0.6, 4);

  /* ---------- the real screens, as lit glass standing in the same dark room ---------- */
  const load = (f) => { const t = new T.TextureLoader().load(`assets/shots/${f}.webp`); t.anisotropy = 8; return t; };
  const screens = [];
  function screen(file, w, h, x, y, z, turn) {
    const make = (mirror) => {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.ShaderMaterial({
        transparent: true, uniforms: { map: { value: load(file) }, on: { value: 0 }, real: { value: 1 }, size: { value: new T.Vector2(w, h) }, mirror: { value: mirror } },
        vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec2 u;uniform sampler2D map;uniform float on,mirror,real;uniform vec2 size;
          void main(){vec2 p=(u-.5)*size;float r=.07;vec2 e=abs(p)-size*.5+r;float d=length(max(e,0.))-r+min(max(e.x,e.y),0.);float a=smoothstep(.006,-.006,d);
          vec3 c=pow(texture2DLodEXT(map,u,real>.99?max(0.,log2(length(fwidth(u)*vec2(textureSize(map,0))))-.4):(1.-real)*7.).rgb,vec3(2.2))*on;c+=vec3(1.,.78,.5)*pow(1.-real,2.)*on*.5;float edge=smoothstep(.016,.0,abs(d+.008));c+=vec3(.9,.75,.55)*edge*.35*on;
          if(mirror>.5)a*=.3*pow(1.-u.y,3.);gl_FragColor=vec4(c,a*smoothstep(0.,.25,on));}`,
      }));
      if (mirror) m.scale.y = -1;
      return m;
    };
    const g = new T.Group(); const a = make(0); const b = make(1); a.position.y = y; b.position.y = -y;
    g.add(a, b); g.position.set(x, 0, z); g.rotation.y = turn; scene.add(g);
    const s = { g, map: a.material.uniforms.map.value, set on(v) { a.material.uniforms.on.value = v; b.material.uniforms.on.value = v; g.visible = v > 0.002; }, set real(v) { a.material.uniforms.real.value = v; b.material.uniforms.real.value = v; } };
    screens.push(s); return s;
  }
  const mind = screen('mindstage', 4.8, 2.56, 0, 1.4, -11, 0);
  const BIO = 40;
  const phones = [screen('bio2', 1.18, 2.57, BIO - 1.42, 1.4, -0.5, 0.42), screen('bio1', 1.18, 2.57, BIO, 1.4, 0, 0), screen('bio3', 1.18, 2.57, BIO + 1.42, 1.4, -0.5, -0.42)];

  /* three stage lamps that switch on one after another above the first screen */
  const lamps = [-1.7, 0, 1.7].map((x) => {
    const m = new T.Mesh(new T.PlaneGeometry(3.4, 5.4), new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { on: { value: 0 } },
      vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec2 u;uniform float on;void main(){float w=mix(.46,.03,u.y);float a=smoothstep(w,w*.25,abs(u.x-.5))*smoothstep(0.,.45,u.y)*smoothstep(1.,.9,u.y);gl_FragColor=vec4(vec3(1.,.74,.42)*a*on,1.);}',
    }));
    m.userData.x = x; m.visible = false; scene.add(m); return m;
  });

  /* the first screen comes apart into dust, the dust crosses the air, and settles as the second project */
  const swarm = new T.Points(new T.BufferGeometry(), new T.ShaderMaterial({
    transparent: true, uniforms: { m: { value: 0 }, scale: { value: 1 }, alpha: { value: 1 }, clock: { value: 0 }, a: { value: null }, b0: { value: null }, b1: { value: null }, b2: { value: null } },
    vertexShader: `attribute vec3 to;attribute vec2 ua,ub;attribute vec3 k;uniform sampler2D a,b0,b1,b2;uniform float m,scale,clock;varying vec3 C;varying float E;
      vec3 swirl(vec3 p){return vec3(sin(p.y*1.3+p.z*2.1+clock*.6),sin(p.z*1.7+p.x*1.1+clock*.5),sin(p.x*1.9+p.y*1.5+clock*.7));}
      void main(){float d=.34*(.45*k.x+.55*(1.-ua.x));float t=clamp((m-d)/.66,0.,1.);float e=t*t*t*(t*(t*6.-15.)+10.);
        vec3 p=mix(position,to,e);float air=sin(3.14159*pow(t,.8));vec3 q=position*.8+k*2.;p+=(swirl(q)+.6*swirl(q*2.3+4.))*air*vec3(1.6,1.1,1.5)+(k-.5)*air*vec3(3.,2.6,4.);
        vec3 ca=pow(textureLod(a,ua,2.).rgb,vec3(2.2))*1.5;vec3 cb=pow((k.z<.333?textureLod(b0,ub,2.):k.z<.666?textureLod(b1,ub,2.):textureLod(b2,ub,2.)).rgb,vec3(2.2))*.46;
        C=mix(ca,cb,smoothstep(.35,.75,t))+vec3(1.,.72,.4)*air*(.1+.5*pow(k.x,6.));E=air;
        vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(scale/max(-v.z,.2)*mix(1.,.35+.9*k.y*k.y,min(1.,air*2.)),1.,60.);}`,
    fragmentShader: 'varying vec3 C;varying float E;uniform float alpha;void main(){float d=length(gl_PointCoord-.5);float a=mix(1.,smoothstep(.5,.2,d),min(1.,E*4.));if(a*alpha<.02)discard;gl_FragColor=vec4(C,a*alpha);}',
  }));
  swarm.frustumCulled = false; swarm.visible = false; scene.add(swarm);
  let grain = 0.03;
  function setSwarm() {
    const cols = tall ? 130 : 190; const rows = Math.round((cols * 2.56) / 4.8); const n = cols * rows; grain = 4.8 / cols;
    const from = new Float32Array(n * 3); const to = new Float32Array(n * 3); const ua = new Float32Array(n * 2); const ub = new Float32Array(n * 2); const kk = new Float32Array(n * 3);
    const seeded = (i) => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); }; const q = new T.Vector3();
    scene.updateMatrixWorld(true);
    for (let i = 0; i < n; i += 1) {
      const x = ((i % cols) + 0.5) / cols; const y = (Math.floor(i / cols) + 0.5) / rows; const p = Math.min(2, Math.floor(x * 3));
      q.set((x - 0.5) * 4.8, 1.4 + (y - 0.5) * 2.56, 0).applyMatrix4(mind.g.matrixWorld).toArray(from, i * 3);
      const u = (x * 3) % 1; q.set((u - 0.5) * 1.18, 1.4 + (y - 0.5) * 2.57, 0).applyMatrix4(phones[p].g.matrixWorld).toArray(to, i * 3);
      ua.set([x, y], i * 2); ub.set([u, y], i * 2); kk.set([seeded(i + 1), seeded(i + 7919), (p + 0.5) / 3], i * 3);
    }
    const g = swarm.geometry; [['position', from, 3], ['to', to, 3], ['ua', ua, 2], ['ub', ub, 2], ['k', kk, 3]].forEach(([id, data, size]) => g.setAttribute(id, new T.BufferAttribute(data, size)));
    const un = swarm.material.uniforms; un.a.value = mind.map; phones.forEach((f, i) => { un[`b${i}`].value = f.map; });
  }

  /* a green country, drawn like a map: contour lines, one route, six stops */
  const LAND = 320; const HILLS = 'float hills(vec2 p){float w=smoothstep(2.,26.,abs(p.x+4.*sin(p.y*.05)));return (sin(p.x*.13+1.)*cos(p.y*.11)*3.2+sin(p.x*.21+p.y*.17)*1.7+sin(p.x*.37-p.y*.29)*.7)*mix(.45,1.35,w)+w*4.;}';
  const hills = (x, y) => { const e = clamp((Math.abs(x + 4 * Math.sin(y * 0.05)) - 2) / 24); const w = e * e * (3 - 2 * e); return (Math.sin(x * 0.13 + 1) * Math.cos(y * 0.11) * 3.2 + Math.sin(x * 0.21 + y * 0.17) * 1.7 + Math.sin(x * 0.37 - y * 0.29) * 0.7) * lerp(0.45, 1.35, w) + w * 4; };
  const landMat = new T.ShaderMaterial({
    uniforms: { ...air, lamp: { value: new T.Vector3() } },
    vertexShader: `varying vec3 P;varying vec3 N;${HILLS}void main(){vec3 p=position;p.y=hills(p.xz);float e=.35;N=normalize(vec3(hills(p.xz-vec2(e,0.))-hills(p.xz+vec2(e,0.)),2.*e,hills(p.xz-vec2(0.,e))-hills(p.xz+vec2(0.,e))));P=p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec3 P;varying vec3 N;uniform vec3 low,core,high,sun,lamp;uniform float amount,paper;
      void main(){vec3 n=normalize(N);float s=max(dot(n,normalize(sun+vec3(0.,.22,0.))),0.);
        vec3 deep=mix(vec3(.002,.042,.024),vec3(.10,.27,.15),paper);vec3 lush=mix(vec3(.03,.21,.07),vec3(.34,.52,.22),paper);
        vec3 c=mix(deep,lush,clamp(P.y*.09+.35,0.,1.))*(.45+2.1*s)+core*pow(s,3.)*.35;
        float l=P.y*1.4;float w=fwidth(l);float line=1.-smoothstep(w*.6,w*1.7,abs(fract(l)-.5)*2.*.5);line=1.-smoothstep(0.,w*1.3,abs(fract(l+.5)-.5));
        c+=mix(core*.42,-c*.4,paper)*line*smoothstep(.55,.06,w);
        c+=core*1.1*exp(-distance(P.xz,lamp.xz)*.55);
        float far=distance(cameraPosition.xz-vec2(320.,0.),P.xz);float mist=1.-exp(-pow(far*.0105,1.5)-max(0.,1.5-P.y)*.02);vec3 air=mix(high*.9,low*.8,pow(max(dot(normalize(P+vec3(320.,0.,0.)-cameraPosition),normalize(sun)),0.),9.));gl_FragColor=vec4(mix(c,air,clamp(mist,0.,1.))*amount,1.);}`,
  });
  const land = new T.Group(); land.position.x = LAND; land.visible = false; scene.add(land);
  { const g = new T.PlaneGeometry(210, 230, 210, 230); g.rotateX(-Math.PI / 2); g.translate(0, 0, -50); const m = new T.Mesh(g, landMat); m.frustumCulled = false; land.add(m); }
  const route = new T.CatmullRomCurve3([[5, 0], [-6, -9], [4, -19], [13, -30], [-3, -43], [6, -60]].map(([x, z]) => new T.Vector3(x, 0, z)));
  { const pts = route.getPoints(160); pts.forEach((p) => { p.y = hills(p.x, p.z) + 0.16; }); route.points = pts; route.updateArcLengths(); }
  const trailMat = new T.ShaderMaterial({ transparent: true, uniforms: { done: { value: 0 } }, vertexShader: 'varying float a;void main(){a=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float a;uniform float done;void main(){if(a>done)discard;gl_FragColor=vec4(vec3(1.6,1.05,.42),1.);}' });
  land.add(new T.Mesh(new T.TubeGeometry(route, 420, 0.085, 6), trailMat));
  const flight = new T.CatmullRomCurve3([[-46, 58, 78], [-20, 40, 40], [24, 17, 16], [10, 9, 12], [0, 7.4, 2]].map((p) => new T.Vector3(...p)));
  const planner = screen('yatra', 4.8, 2.7, LAND, 1.4, 0, 0); planner.g.children[1].visible = false;

  /* a night crowd: every light is somebody */
  const seaMat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { on: { value: 0 }, clock: { value: 0 }, px: { value: 8 } },
    vertexShader: 'attribute vec3 k;uniform float on,clock,px;varying vec3 C;void main(){vec3 p=position;float b=clock*2.51327;p.x+=sin(b*.5+k.x*1.2)*.16;p.y+=abs(sin(b*.5+p.x*.12))*.12+k.y*.3;vec4 v=modelViewMatrix*vec4(p,1.);float o=smoothstep(k.z*.75,k.z*.75+.25,on);C=mix(vec3(1.,.62,.28),mix(vec3(1.,.9,.75),vec3(.5,.7,1.),step(.86,k.y)),step(.6,k.y))*o*(.45+.35*sin(clock*1.3+k.x*20.));gl_Position=projectionMatrix*v;gl_PointSize=px*(8.+6.*k.x)/max(-v.z,1.);}',
    fragmentShader: 'varying vec3 C;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(C*(smoothstep(.5,.0,d)*.55+smoothstep(.16,.08,d)),1.);}',
  });
  const sea = new T.Points(new T.BufferGeometry(), seaMat); sea.visible = false; sea.frustumCulled = false; scene.add(sea);
  { const n = 1500; const p = new Float32Array(n * 3); const kk = new Float32Array(n * 3); const rnd = (i) => { const x = Math.sin(i * 78.233 + 4.1) * 43758.5453; return x - Math.floor(x); };
    for (let i = 0; i < n; i += 1) { const deep = rnd(i) ** 0.8; const z = 3.6 - deep * 52; p.set([240 + (rnd(i + 5000) - 0.5) * (12 + deep * 74), -1.1 + deep * 1.7, z], i * 3); kk.set([rnd(i + 900), rnd(i + 1900), deep], i * 3); }
    sea.geometry.setAttribute('position', new T.BufferAttribute(p, 3)); sea.geometry.setAttribute('k', new T.BufferAttribute(kk, 3)); }

  /* contest numbers, cut from the same metal as the name */
  const figures = ['1533', '230', '31', '240+'].map((text) => {
    const g = new T.Group(); const w = [...text].reduce((a, c) => a + LETTERS[c].w - 0.05, 0); let x = -w / 2;
    [...text].forEach((c) => { g.add(new T.Mesh(geo(c).clone().translate(x, 0, 0), M1)); x += LETTERS[c].w - 0.05; }); g.visible = false; scene.add(g); return { g, w };
  });

  /* the arrival: a column of light comes down, and the ground throws sparks */
  const beam = new T.Mesh(new T.PlaneGeometry(5, 14), new T.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending, uniforms: { on: { value: 0 }, head: { value: 0 }, wide: { value: 1 }, clock: air.clock },
    vertexShader: 'varying vec2 P;void main(){P=position.xy+vec2(0.,7.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 P;uniform float on,head,wide,clock;${NOISE}
      void main(){float y=P.y-head;float f=fbm(vec2(P.x*3.,P.y*.9+clock*9.));float x=abs(P.x+(f-.5)*.12*wide)/wide;
        float a=exp(-x*26.)*1.6+exp(-x*7.)*(.15+.55*f)+exp(-x*2.2)*.07;a*=smoothstep(-.02,.25,y)*(.6+.4*smoothstep(7.,1.,y))*smoothstep(2.5,1.6,abs(P.x));gl_FragColor=vec4(mix(vec3(1.,.55,.2),vec3(1.,.93,.8),clamp(a,0.,1.))*a*on,1.);}`,
  }));
  beam.visible = false; beam.renderOrder = 5; scene.add(beam);
  const sparks = new T.Points(new T.BufferGeometry(), new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { k: { value: 0 }, px: { value: 8 } },
    vertexShader: 'attribute vec3 d;uniform float k,px;varying float o;void main(){float life=1.2+2.6*fract(d.x*7.3+d.z*3.1);float slow=(1.-exp(-k*2.2))/2.2;vec3 p=position+d*slow*5.;p.y+=-.55*k*k*.35;p.y=abs(p.y);p.x+=sin(k*2.+d.z*9.)*.08*k;o=clamp(1.-k/life,0.,1.);vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=px*(1.+2.*fract(d.y*9.7))/max(-v.z,.4);}',
    fragmentShader: 'varying float o;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(mix(vec3(1.,.35,.08),vec3(1.,.85,.6),o)*smoothstep(.5,.05,d)*o*1.8,1.);}',
  }));
  { const n = 420; const p = new Float32Array(n * 3); const d = new Float32Array(n * 3); const rnd = (i) => { const x = Math.sin(i * 41.37 + 2.7) * 43758.5453; return x - Math.floor(x); };
    for (let i = 0; i < n; i += 1) { const a = rnd(i) * Math.PI * 2; const f = 0.25 + rnd(i + 700) ** 2 * 1.5; d.set([Math.cos(a) * f, (0.15 + rnd(i + 1400)) * f * 0.75, Math.sin(a) * f * 0.8], i * 3); }
    sparks.geometry.setAttribute('position', new T.BufferAttribute(p, 3)); sparks.geometry.setAttribute('d', new T.BufferAttribute(d, 3)); }
  sparks.visible = false; sparks.frustumCulled = false; scene.add(sparks);

  /* two small lights for the quiet moments */
  const dotTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.18, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
  const dot = (colour) => { const s = new T.Sprite(new T.SpriteMaterial({ map: dotTex, color: colour, transparent: true, blending: T.AdditiveBlending, depthTest: false })); s.visible = false; scene.add(s); return s; };
  const gold = dot('#ffc27a'); const blue = dot('#9cc2ff');
  /* the ones already waiting at the end of the page */
  const stops = [0, 1, 2, 3, 4, 5].map((i) => { const q = dot('#ffcf7a'); const p = route.getPoint(i / 5); q.position.set(LAND + p.x, p.y + 0.3, p.z); return q; });
  const kin = [[-0.62, 0.16, 0.5], [-0.3, -0.12, 0.38], [0.02, 0.2, 0.56], [0.34, -0.06, 0.34], [0.6, 0.14, 0.44]].map(([x, y, size]) => Object.assign(dot('#ff9a48'), { spot: [x, y, size] }));

  /* ---------- the lens: motion blur, focus, bloom, grain ---------- */
  const target = new T.WebGLMultisampleRenderTarget(4, 4, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter });
  const lens = new T.ShaderMaterial({
    uniforms: { t: { value: target.texture }, pan: { value: new T.Vector2() }, rush: { value: 0 }, blur: { value: 0 }, fade: { value: 1 }, flare: { value: 0 }, ar: { value: 1 }, time: { value: 0 }, mid: { value: new T.Vector2(0.5, 0.5) }, sun: { value: new T.Vector2(0.5, 0.5) }, rays: { value: 0 }, ring: { value: new T.Vector4(0.5, 0.5, 0, 0) }, wash: { value: 0 } },
    vertexShader: 'varying vec2 u0;void main(){u0=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 u0;uniform vec4 ring;uniform sampler2D t;uniform vec2 pan,mid,sun;uniform float rays,wash,rush,blur,fade,flare,ar,time;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+time)*43758.5453);}
      void main(){vec2 u=u0;vec2 rv=(u0-ring.xy)*vec2(ar,1.);float rd=length(rv);u-=normalize(rv+1e-5)/vec2(ar,1.)*exp(-pow((rd-ring.z)*9.,2.))*ring.w;vec3 c=vec3(0.);float j=h(u*917.);
        if(blur>.0005){for(int i=0;i<40;i++){float k=(float(i)+.5)/40.;float a=float(i)*2.39996+j*6.283;vec2 o=vec2(cos(a),sin(a)*ar)*sqrt(k)*blur;vec3 s=texture2DLodEXT(t,u+o,3.).rgb;c+=s*(1.+2.*dot(s,vec3(.33)));}c/=40.*1.25;}
        else{for(int i=0;i<20;i++){float k=(float(i)+j)/20.-.5;vec2 q=u+pan*k;q=mid+(q-mid)*(1.-rush*(k+.5));c+=texture2DLodEXT(t,q,0.).rgb;}c/=20.;}
        vec3 b=vec3(0.);for(int i=3;i<7;i++)b+=texture2DLodEXT(t,u,float(i)).rgb;b*=.25;c+=b*b/(b+.6)*.55;
        vec3 s=vec3(0.);for(int i=-9;i<=9;i++)s+=max(texture2DLodEXT(t,u+vec2((float(i)+j-.5)*.035,0.),4.).rgb-.25,0.)*(1.-abs(float(i))/10.);c+=s*vec3(1.,.72,.45)*flare*.12;
        if(rays>.001){vec3 g=vec3(0.);for(int i=0;i<26;i++){float k=(float(i)+j)/26.;vec3 q=texture2DLodEXT(t,mix(u,sun,k*.8),2.).rgb;g+=max(q-.28,0.)*(1.-k*.75);}c+=g/26.*rays*vec3(1.,.86,.66);}
        c=mix(c,vec3(1.5,1.08,.62),wash);c*=1.-.4*pow(length((u-.5)*vec2(1.,.85))*1.25,2.6);c*=fade;c=c/(1.+c*.35)*1.2;c=pow(max(c,0.),vec3(1./2.2));c+=(h(u*vec2(1311.,771.))-.5)*.022;gl_FragColor=vec4(c,1.);}`,
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), lens); const post = new T.Scene(); post.add(quad); const flat = new T.Camera();

  let tall = null; let quality = 1;
  function resize() {
    const w = innerWidth; const h = innerHeight; const k = Math.min(devicePixelRatio || 1, w * h > 9e5 ? 1.25 : 1.75) * quality;
    gl.setPixelRatio(k); gl.setSize(w, h, false); target.setSize(Math.round(w * k), Math.round(h * k));
    cam.aspect = w / h; lens.uniforms.ar.value = w / h;
    if (tall !== (w / h < 1)) { tall = w / h < 1; setName(tall); mind.g.position.set(spots.A5.x, spots.A5.y - 1.03, -11); lamps.forEach((l) => l.position.set(spots.A5.x + l.userData.x, spots.A5.y + 1.75, -11.5)); setSwarm(); light.land.value.set(tall ? 0 : (spots.N6.x + spots.K7.x) / 2, 0, 0.35); }
  }

  /* ---------- camera ---------- */
  const v = (x, y, z) => new T.Vector3(x, y, z);
  function look(pos, at, fov = 35, roll = 0) { cam.position.copy(pos); cam.up.set(Math.sin(roll), Math.cos(roll), 0); cam.fov = fov; cam.lookAt(at); cam.updateProjectionMatrix(); }
  function box(i, x, y, w, h, colour, power) { light.boxes.value[i].set(x, y, w, h); light.tint.value[i].set(colour).multiplyScalar(power); }
  const reset = () => { [0, 1, 2].forEach((i) => box(i, 0, 0, 0.1, 0.1, '#000', 0)); Object.assign(lens.uniforms.pan.value, { x: 0, y: 0 }); lens.uniforms.rush.value = 0; lens.uniforms.blur.value = 0; lens.uniforms.flare.value = 0; lens.uniforms.fade.value = 1; lens.uniforms.mid.value.set(0.5, 0.5); screens.forEach((s) => { s.on = 0; }); gold.visible = blue.visible = false; light.ink.value = 1; light.soft.value = 0.5; light.base.value = 0.055; world('home'); air.smog.value = 0; heaven(0); lens.uniforms.wash.value = 0; mind.real = 1; phones.forEach((q) => { q.real = 1; }); kin.forEach((q) => { q.visible = false; }); lamps.forEach((l) => { l.visible = false; }); stops.forEach((l) => { l.visible = false; }); figures.forEach((f) => { f.g.visible = false; }); land.visible = false; sea.visible = false; swarm.visible = false; beam.visible = false; sparks.visible = false; air.ecl.value.w = 0; light.wave.value = 99; lens.uniforms.ring.value.w = 0; };
  /* every chapter has its own air: [high, low, core, strength] for night and for day */
  const lin = (hex) => new T.Color(hex).convertSRGBToLinear();
  const worlds = {
    home: [['#1d3558', '#e39a6c', '#ffdca6', 1], ['#86abd0', '#f2bd92', '#fff0d2', 1.5]],
    mind: [['#1d2c4c', '#d98f62', '#ffdca6', 1], ['#a3b4c8', '#eebf94', '#fff0d2', 1.45]],
    bio: [['#1d3558', '#9fc3cf', '#f4efdc', 1], ['#9cc3d8', '#cfe3e4', '#ffffff', 1.4]],
    yatra: [['#0f4a4a', '#f0b45c', '#ffe2a0', 1], ['#8fc2b4', '#e6d58c', '#fff6cf', 1.4]],
    proof: [['#140406', '#b3202a', '#ff8d6b', 1], ['#e9ddd0', '#d9584c', '#ffd9c4', 1.25]],
    about: [['#24395f', '#a98fa6', '#f2b48c', 0.8], ['#a9c0dc', '#eab59c', '#ffe9d6', 0.95]],
    plain: [['#16243d', '#33415c', '#8a97b0', 1], ['#d6dfe6', '#e6e2da', '#ffffff', 1.4]],
    night: [['#0d1a36', '#4b67a0', '#ffc98a', 1], ['#33406e', '#e0793f', '#ffd08a', 1.15]],
  };
  Object.values(worlds).forEach((w) => w.forEach((p) => { for (let i = 0; i < 3; i += 1) p[i] = lin(p[i]); }));
  let day = 0; let power = 1; const tint = new T.Color();
  function world(a, b = a, k = 0) {
    const p = worlds[a]; const q = worlds[b]; /* night to day is a slow sunrise, so `day` can be anything from 0 to 1 */
    ['high', 'low', 'core'].forEach((n, i) => air[n].value.copy(p[0][i]).lerp(p[1][i], day).lerp(tint.copy(q[0][i]).lerp(q[1][i], day), k));
    power = lerp(lerp(p[0][3], p[1][3], day), lerp(q[0][3], q[1][3], day), k);
    air.paper.value = b === 'night' ? 0 : day;
  }
  const heaven = (amount, x = 0, y = 0.05, shade = 0, rays = amount * 0.75) => { light.rim.value = amount * 1.3; air.amount.value = amount * power; air.sun.value.set(x, y, -1); air.shade.value = shade; lens.uniforms.rays.value = rays; };

  /* the opening: glimpses, silence, one small light, then the whole name */
  const HIT = 6;
  const glimpses = [
    { a: 0.7, b: 1.75, at: 'A1', p: [0.62, 0.06, 1.05], q: [0.2, 0.24, 0.62], l: [-0.08, 0.36, 0.1], x: [-6, 5], c: '#ffbf78' },
    { a: 1.95, b: 2.75, at: 'S3', p: [-0.9, 0.8, 0.85], q: [-0.3, 0.55, 0.6], l: [0.05, 0.42, 0.1], x: [6, -6], c: '#ffe3bd' },
    { a: 2.9, b: 3.45, at: 'K7', p: [0.2, -0.04, 0.8], q: [0.72, 0.1, 0.66], l: [0, 0.42, 0.1], x: [-5, 6], c: '#ff9d5c' },
    { a: 3.6, b: 4.0, at: 'N10', p: [-0.6, 1.0, 0.66], q: [-0.1, 0.8, 0.5], l: [0.1, 0.4, 0.1], x: [6, -3], c: '#ffd9a6' },
    { a: 4.0, b: 4.32, at: 'R2', p: [0.5, 0.5, 0.7], q: [0.15, 0.42, 0.5], l: [0, 0.4, 0.1], x: [-4, 4], c: '#ffbf78' },
    { a: 4.32, b: 4.58, at: 'L4', p: [-0.5, 0.1, 0.6], q: [-0.2, 0.2, 0.46], l: [0, 0.3, 0.1], x: [4, -2], c: '#ffe3bd' },
    { a: 4.58, b: 4.8, at: 'H8', p: [0.1, 0.36, 0.62], q: [0.1, 0.36, 0.36], l: [0.05, 0.36, 0], x: [-3, 4], c: '#ffffff' },
  ];
  const home = () => { const t = Math.tan((35 * Math.PI) / 360); const d = Math.max((wide.w * (tall ? 1.14 : 1.16)) / (2 * t * cam.aspect), 3); return v(0, tall ? wide.h * 0.1 : 0.62, d); };
  const homeAt = () => v(0, tall ? wide.h * -0.12 : -0.14, 0);

  function opening(t) {
    reset(); name.visible = wet.visible = true;
    const g = glimpses.find((s) => t >= s.a && t < s.b);
    if (g) {
      const k = (t - g.a) / (g.b - g.a); const o = spots[g.at]; const mixp = (i) => lerp(g.p[i], g.q[i], k);
      look(v(o.x + mixp(0), o.y + mixp(1), mixp(2)), v(o.x + g.l[0], o.y + g.l[1], g.l[2]), 38, lerp(0.2, 0.05, k) * Math.sign(g.p[0]));
      lens.uniforms.pan.value.set(0.45 * Math.exp(-(t - g.a) * 13) + 0.35 * Math.exp((t - g.b) * 16), 0); /* every cut leaves and lands at speed */
      box(0, o.x + lerp(g.x[0], g.x[1], k), 1.5, 0.7, 6, g.c, 1.5);
      box(1, o.x - lerp(g.x[0], g.x[1], k) * 0.7, 5, 5, 0.25, '#5f86c9', 0.35);
      heaven(0.05 + 0.035 * glimpses.indexOf(g), 0, 0.05, 0, 0.3); lens.uniforms.fade.value = (g.a < 4 ? Math.min(1, (t - g.a) / 0.1) : 1); lens.uniforms.flare.value = 0.5;
      return;
    }
    if (t < HIT) {
      if (t > 5.05) { /* silence, then one small light falls */
        const k = (t - 5.05) / (HIT - 5.05); const l = light.land.value; light.wave.value = 0; const up = 1 - ramp(k, 0.1, 0.95);
        look(v(l.x + 0.5, 0.32, home().z * 0.42), v(l.x, 0.3 + up * 1.9, 0), 38, 0.05); /* we wait low, looking up at it */
        fall(1, lerp(9, 0, k ** 2.2), lerp(0.25, 0.8, k)); lens.uniforms.pan.value.y = 0.09 * k * k; lens.uniforms.flare.value = 0.4 * k;
      } else lens.uniforms.fade.value = 0;
      return;
    }
    settle((t - HIT));
  }
  function fall(on, head, wide) {
    const l = light.land.value; const b = beam.material.uniforms; beam.visible = on > 0.003; beam.position.set(l.x, 7, l.z);
    b.on.value = on; b.head.value = head; b.wide.value = wide;
  }
  /* full name: it lands beside us, we are thrown back, and a dark sun lights up behind the name */
  function settle(k) {
    const hit = Math.exp(-k * 2.6); const h = home();
    const back = Math.exp(-k * 1.9); const l = light.land.value; const shake = 0.055 * Math.exp(-k * 3.2); const a = homeAt();
    look(v(Math.sin(k * 0.25) * 0.35 + (l.x + 0.5) * back + Math.sin(k * 71) * shake, lerp(h.y, 0.3, back) + Math.sin(k * 87 + 1) * shake, h.z * (1 - 0.58 * back)), v(lerp(a.x, l.x, back), lerp(a.y, 0.3, back), 0), 35, 0.05 * back + Math.sin(k * 63) * shake * 0.35);
    fall(Math.exp(-k * 2.1) * 1.5, 0, 0.8 + 2.2 * Math.min(1, k * 2)); if (k < 0.02) beam.visible = true;
    sparks.visible = k < 4; sparks.position.set(l.x, 0, l.z); sparks.material.uniforms.k.value = k; sparks.material.uniforms.px.value = target.height * 0.02;
    const sweep = Math.sin(k * 0.32 - 0.9) * 7;
    box(0, sweep, 0.4, 3.2, 3.4, '#ffc78a', 0.85 + hit * 1.5);
    box(1, sweep - 9, 2, 1.1, 7, '#fff1dc', 0.8 + hit); box(2, sweep + 10, 3, 1.4, 6, '#6d97df', 0.55);
    light.soft.value = 1.6; light.base.value = 0.62; light.ink.value = lerp(1, 0.045, day); heaven(ramp(k, -1.2, 2.2) * (tall ? 0.58 : 0.7) + hit * 0.25, tall ? 0.1 : 0.045, tall ? 0.15 : 0.03, lerp(tall ? 0.85 : 0.55, tall ? 1 : 0.85, day), tall ? 0.3 : 0.6); lens.uniforms.wash.value = Math.exp(-k * 14) * 0.05;
    const m = v(0, wide.h / 2, 0).project(cam); air.ecl.value.set(m.x * cam.aspect, m.y, (tall ? 0.42 : 0.74) * (1 - Math.exp(-k * 1.7)) + 0.02 * k / (1 + k), (0.42 + 1.5 * Math.exp(-k * 0.7)) * lerp(1, 0.7, day));
    air.disc.value = 0.72 * lerp(1, 0.3, day); air.spin.value = 0.9 + k * 0.05;
    const c = light.land.value.clone().project(cam); light.wave.value = k < 4 ? k * 5.2 + 0.1 : 99;
    lens.uniforms.ring.value.set(c.x / 2 + 0.5, c.y / 2 + 0.5, k * 0.75, 0.07 * Math.exp(-k * 1.9)); /* where it lands, everything lights up */ lens.uniforms.flare.value = 0.5 + hit * 2.2; lens.uniforms.rush.value = hit * 0.05;
  }

  /* everything below the opening: s counts screens scrolled */
  function rest(s, k) {
    const hole = v(spots.A5.x, spots.A5.y + 0.37, 0.1); const far = Math.max(1, 1.78 / cam.aspect);
    name.visible = wet.visible = s < 1.12;
    if (s < 1.12) { /* through the letter A, towards the light behind it */
      settle(k); const h = cam.position.clone(); const e = clamp(s / 1.12); const z = e ** 2.6; const side = ramp(e, 0, 0.72);
      const p = v(lerp(h.x, hole.x, side), lerp(h.y, hole.y, side), lerp(h.z, -1.6, z));
      const a = homeAt(); const ahead = v(hole.x, hole.y, -11); look(p, v(lerp(a.x, ahead.x, side), lerp(a.y, ahead.y, side), lerp(a.z, ahead.z, side)), 35);
      const near = ramp(e, 0.62, 0.86) * (1 - ramp(e, 0.93, 1)); lens.uniforms.rush.value = near * 0.3; cam.rotateZ(0.22 * ramp(e, 0.3, 0.95)); air.ecl.value.z *= 1 + 5 * e ** 2; air.ecl.value.w *= 1 - ramp(e, 0.55, 0.85); beam.visible = false;
      const c = hole.clone().project(cam); if (p.z > 0.3) lens.uniforms.mid.value.set(c.x / 2 + 0.5, c.y / 2 + 0.5);
      mind.on = ramp(e, 0.6, 0.9) * 1.4; mind.real = 0; lens.uniforms.wash.value = Math.max(lens.uniforms.wash.value, ramp(e, 0.88, 1) * 0.85);
      gold.visible = true; gold.material.opacity = ramp(e, 0.2, 0.5); gold.scale.setScalar(0.2); gold.position.set(hole.x, hole.y, lerp(-2, -7, e));
    } else if (s < 4.6) {
      reset(); const up = ramp(s, 4.2, 4.6); const m = clamp((s - 2.5) / 0.85); const go = ramp(m, 0.12, 0.86);
      /* blank light, a hard cut to the dark, then the lamps come on one by one */
      const e = clamp((s - 1.12) / 1.5); const c = v(hole.x, hole.y, -11); const d = tall ? 14.6 : 7.8 * far;
      const angle = lerp(0, -0.42, Math.sin(clamp(e * 1.25) * Math.PI * 0.75));
      const p = v(hole.x, hole.y, -1.6).lerp(v(c.x + Math.sin(angle) * d, c.y + 0.15, c.z + Math.cos(angle) * d), 1 - (1 - e) ** 3);
      const at = v(hole.x, hole.y, -11).lerp(c.clone().add(tall ? v(0, -1.35, 0) : v(-1.6 * far, 0, 0)), ramp(e, 0, 0.55));
      /* the second project, seen on the same slow curve */
      const e2 = clamp((s - 2.78) / 1.9); const d2 = tall ? 14.4 : 7.5 * far; const turn = lerp(0.34, -0.12, 1 - (1 - e2) ** 2); const c2 = v(BIO, 1.4, 0);
      p.lerp(v(c2.x + Math.sin(turn) * d2, 1.5, Math.cos(turn) * d2), go); at.lerp(c2.clone().add(tall ? v(0, -1.55, 0) : v(-1.7 * far, 0, 0)), go);
      look(p, at, 35 + 14 * Math.sin(go * Math.PI), 0.1 * Math.sin(go * Math.PI)); lens.uniforms.pan.value.x = 0.16 * Math.sin(go * Math.PI) ** 2;
      if (s < 2.5 + 0.85) {
        const lamp = [1.27, 1.36, 1.45].map((x) => ramp(s, x, x + 0.018)); const all = (lamp[0] + lamp[1] + lamp[2]) / 3; const gone = ramp(m, 0, 0.25);
        const place = ramp(s, 1.5, 1.95); lens.uniforms.wash.value = s < 1.21 ? 0.85 : 0;
        world('mind', 'bio', go); heaven(lerp(lerp(0.04, 0.12, all), 0.85, place), lerp(0.12, -0.16, go), lerp(0.13, 0.1, go), ramp(s, 1.3, 1.7), 0.5 * place);
        lamps.forEach((l, i) => { const o = lamp[[1, 0, 2][i]] * (1 - gone) * lerp(1, 0.35, place); l.visible = o > 0; l.material.uniforms.on.value = o * 0.32; });
        mind.on = m > 0.004 ? 0 : 1.5 * (0.04 + 0.96 * all); mind.real = ramp(s, 1.3, 1.62);
      }
      if (m > 0.004 && m < 1) {
        swarm.visible = true; const un = swarm.material.uniforms; un.m.value = m; un.clock.value = k; un.alpha.value = 1 - ramp(m, 0.95, 1);
        un.scale.value = (grain * 1.5 * target.height) / (2 * Math.tan((cam.fov * Math.PI) / 360));
      }
      if (s >= 2.5 + 0.85) { world('bio'); heaven(tall ? 0.6 : 0.8, -0.16, tall ? 0.06 : 0.1, 1 - up, 0.45); }
      air.smog.value = film.haze * ramp(s, 3.1, 3.5) * (1 - up);
      phones.forEach((q) => { q.on = 0.46 * ramp(m, 0.93, 0.99) * (1 - 0.35 * air.smog.value); });
      guide(lerp(c.x + (tall ? 1.4 : 1.7), BIO + (tall ? 1.4 : 1.9), go), lerp(c.y + 1.6, 3, go), lerp(c.z + 0.4, 0.4, go), k); gold.visible = s > 1.21;
      if (up > 0) { cam.position.y += up * up * 6; cam.rotateX(up * up * 0.9); lens.uniforms.pan.value.y = -0.35 * up * up; lens.uniforms.wash.value = ramp(up, 0.55, 1) * 0.8; } /* up through the cloud */
    } else if (s < 6.2) aerial(s, k);
    else if (s < 7.5) numbers(s, k);
    else if (s < 9) still(s, k);
    else crowd(s, k);
  }

  /* Yatranama: out of the cloud, a long fast dive over a green country drawn like a map, then calm */
  function aerial(s, k) {
    reset(); world('yatra'); land.visible = true; const g = clamp((s - 4.6) / 0.8); const u = 1 - (1 - g) ** 2.3; const calm = clamp((s - 5.35) / 0.85); const out = ramp(s, 6.05, 6.2);
    const d = tall ? 14.8 : 8 * Math.max(1, 1.78 / cam.aspect); const c = v(LAND, 7.4, 2 - d); const p = flight.getPoint(u); p.x += LAND + Math.sin(calm * 1.4) * 0.9;
    const end = c.clone().add(tall ? v(0, -1.5, 0) : v(-1.62 * Math.max(1, 1.78 / cam.aspect), -0.1, 0)); const ahead = flight.getPoint(Math.min(1, u + 0.16)); ahead.x += LAND; ahead.y -= 5; ahead.z -= 12;
    const speed = Math.sin(Math.PI * clamp(g * 1.05)) ** 1.5; look(p, ahead.lerp(end, ramp(u, 0.55, 1)), 35 + 16 * speed, 0.42 * Math.sin(u * Math.PI * 2) * (1 - u));
    lens.uniforms.rush.value = 0.13 * speed; heaven(0.85 * (1 - out), 0.14, tall ? 0.16 : 0.1, ramp(s, 5.2, 5.45), 0.5 * (1 - out)); lens.uniforms.wash.value = 0.8 * (1 - ramp(s, 4.6, 4.78));
    const trail = ramp(s, 4.75, 5.9); trailMat.uniforms.done.value = trail; const at = route.getPoint(Math.min(trail, 0.999)); landMat.uniforms.lamp.value.copy(at);
    stops.forEach((q, i) => { const o = ramp(trail, i / 5 - 0.03, i / 5 + 0.01) * (1 - out); q.visible = o > 0; q.material.opacity = o; q.scale.setScalar(1.1 + 0.8 * Math.exp(-(((trail - i / 5) * 9) ** 2))); });
    gold.visible = out < 1; gold.material.opacity = 1; gold.position.set(LAND + at.x, at.y + 0.5, at.z); gold.scale.setScalar(1.5);
    planner.g.position.set(c.x, c.y - 1.4, c.z); planner.g.rotation.y = -0.22 + calm * 0.12; planner.on = ramp(s, 5.0, 5.3) * (1 - out) * 1.25; planner.real = ramp(s, 5.1, 5.5);
  }

  /* contests: the only chapter with hard cuts. Four numbers, four angles, black and red */
  const shots = [
    { p: [-0.5, -0.32, 1], l: [0.02, 0.1], roll: 0.09, x: [-4.5, 3] }, { p: [0.62, 0.3, 0.92], l: [-0.02, 0], roll: -0.12, x: [1.5, -3] },
    { p: [-0.12, 0.5, 0.86], l: [0, -0.03], roll: 0.05, x: [-4, 4] }, { p: [0, -0.06, 1.06], l: [0, 0.03], roll: 0, x: [-5, 2] },
  ];
  function numbers(s, k) {
    reset(); world('proof'); const beat = clamp((s - 6.25) / 0.25, 0, 4.6); const i = Math.min(3, Math.floor(beat)); const e = beat - i; const q = shots[i]; const f = figures[i];
    if (s < 6.25) { lens.uniforms.fade.value = 0; return; }
    f.g.visible = true; const push = 1 - (1 - clamp(e)) ** 3; const slam = Math.exp(-e * 9); const fit = Math.max((f.w * (tall ? 1.16 : 1.5)) / (2 * Math.tan((35 * Math.PI) / 360) * cam.aspect), 2.6);
    look(v(q.p[0] * fit * 0.55, 0.36 + q.p[1] * fit * 0.4, q.p[2] * fit * lerp(1.16, 1, push) - slam * fit * 0.2), v(q.l[0] * f.w, (tall ? 0.1 : 0.3) + q.l[1], 0.1), 35, q.roll * lerp(1.3, 0.8, push));
    const sweep = lerp(q.x[0], q.x[1], clamp(e * 0.7 + Math.sin(k * 0.3) * 0.08)); box(0, sweep, 0.6, 1.5, 5, '#ffe9dc', 1.5 + slam); box(1, sweep + 5.5, 1, 0.5, 7, '#ff5a3c', 1.4); box(2, -sweep, 4.5, 7, 0.35, '#ff3326', 1);
    light.base.value = 0.07; light.soft.value = 0.6; light.ink.value = lerp(1, 0.22, day); heaven(0.3 + 0.5 * day, 0.02, 0.02, 0, 0.35);
    lens.uniforms.pan.value.set(0.4 * slam * (i % 2 ? -1 : 1), 0); lens.uniforms.ring.value.set(0.5, 0.45, e * 1.6, 0.05 * Math.exp(-e * 6)); lens.uniforms.flare.value = 0.5 + slam;
  }

  /* about and skills: after the noise nothing moves but two lights */
  function still(s, k) {
    reset(); const dim = ramp(s, 8.4, 8.52); world('about', 'plain', dim); const d = 8;
    look(v(120, 1.6, d), v(120 + Math.sin(k * 0.1) * 0.15, 1.75, 0)); heaven(lerp(0.72, lerp(0.16, 0.62, day), dim), tall ? 0.05 : 0.3, tall ? 0.14 : -0.03, 1 - dim, 0.2 * (1 - dim));
    lens.uniforms.wash.value = 0.5 * (1 - ramp(s, 7.5, 7.62)); lens.uniforms.blur.value = lerp(0.02, 0.006, ramp(s, 7.55, 7.95)) * (1 - ramp(s, 8.5, 8.6));
    const near = ramp(s, 7.6, 8.4); const right = tall ? 0 : 2.25; [[gold, 1], [blue, -1]].forEach(([q, m]) => {
      q.visible = dim < 1; q.material.opacity = 0.95 * (1 - dim); q.scale.setScalar(m > 0 ? 0.95 : 0.8);
      q.position.set(120 + right + m * lerp(1.5, 0.34, near) * (tall ? 0.7 : 1), (tall ? 3.1 : 2) + Math.sin(k * 0.55 + m) * 0.12 + m * 0.1, 0);
    });
    /* the end credits roll inside an eclipse: the light is all there, held back, and by the last line it gets out */
    if (dim > 0) {
      const q = clamp((s - 8.45) / 0.55); const out = ramp(q, 0.84, 1);
      air.ecl.value.set(0, 0, (tall ? 0.8 : Math.min(1.2, cam.aspect * 0.7)) * (1 - 0.25 * out), dim * (tall ? lerp(0.2, 0.45, q) : lerp(0.3, 0.8, q)) + out * 1.8);
      air.disc.value = dim * (1 - 0.5 * out); air.spin.value = lerp(3.5, 1.57, q); lens.uniforms.wash.value = Math.max(lens.uniforms.wash.value, 0.7 * ramp(q, 0.93, 1));
    }
  }

  /* contact: the light gets home, and it was never the only one */
  function crowd(s, k) {
    reset(); const end = ramp(s, 10.25, 10.4); world('night'); lens.uniforms.wash.value = 0.7 * (1 - ramp(s, 9, 9.2)); const rise = ramp(s, 9, 9.9);
    look(v(240, 1.7 + rise * 1.5, 8), v(240, 1.7 + rise * 0.75, 0), 38); heaven(0.62 * (1 - end), 0, -0.1, 0, 0.35 * (1 - end));
    if (day > 0.01 && end > 0) { world('plain'); heaven(end * 0.9 * day, 0, 0.6, 0, 0); air.paper.value = 0; } /* by day the film ends in white, not black */
    sea.visible = end < 1; seaMat.uniforms.on.value = ramp(s, 9.02, 9.6) * (1 - end); seaMat.uniforms.clock.value = k; seaMat.uniforms.px.value = target.height * 0.011;
    lens.uniforms.blur.value = 0.004 + 0.012 * (1 - ramp(s, 9, 9.35)); guide(236, 4.6, 0, k); quiet(1 - end, k, s);
    if (end >= 1) { const fall = clamp((s - 10.45) / 0.3); kin.forEach((q) => { q.visible = false; }); blue.visible = false; gold.visible = fall > 0 && fall < 1; gold.material.opacity = Math.sin(fall * Math.PI) ** 0.5; gold.scale.setScalar(0.2); gold.position.set(240, 6.4 - fall * fall * 3, 0); }
  }

  /* one small light goes ahead of the camera all the way down the page */
  function guide(x, y, z, k) {
    gold.visible = true; gold.material.opacity = 1; gold.scale.setScalar(0.24);
    gold.position.set(x + Math.sin(k * 0.5) * 0.12, y + Math.sin(k * 0.8) * 0.07, z);
  }
  /* rack focus: the work melts away, the light comes back with company, and the others are already there */
  function quiet(f, k, s) {
    if (f <= 0) return;
    const dir = cam.getWorldDirection(v(0, 0, 0)); const right = v(0, 1, 0).cross(dir).normalize().negate(); const mid = cam.position.clone().addScaledVector(dir, 6);
    const place = (x, y) => mid.clone().addScaledVector(right, x * (tall ? 0.8 : 1.15)).add(v(0, (tall ? -0.75 : -1.12) + y * 0.5, 0));
    const near = ramp(s, 9.05, 9.75); const seen = f;
    kin.forEach((q, i) => {
      const [x, y, size] = q.spot; const o = ramp(s, 9.05 + i * 0.05, 9.25 + i * 0.05) * seen; q.visible = o > 0; q.material.opacity = o * 0.7;
      q.position.copy(place(x, y + Math.sin(k * 0.5 + i * 1.7) * 0.05));
      q.scale.setScalar(size * 0.8);
    });
    gold.position.lerp(place(0.16, 0.42), near); gold.scale.setScalar(lerp(0.24, 0.3, near)); gold.material.opacity = seen;
    blue.visible = true; blue.position.copy(place(lerp(3.2, 0.44, near), lerp(1.4, 0.36, near))); blue.scale.setScalar(0.26); blue.material.opacity = f * 0.9;
  }

  /* ---------- clock: every block of the page owns a stretch of the film ---------- */
  const blocks = [...document.querySelectorAll('[data-s]')].map((el) => { const n = el.dataset.s.split(' ').map(Number); return { el, a: n[0], stay: n.length > 2 ? n[1] : null, b: n[n.length - 1], top: 0, size: 1 }; });
  const panels = [...document.querySelectorAll('[data-on]')].map((el) => { const [a, b] = el.dataset.on.split(' ').map(Number); return { el, a, b, first: a < 0, cut: 'cut' in el.dataset }; });
  const measure = () => blocks.forEach((q) => { const r = q.el.getBoundingClientRect(); q.top = r.top + scrollY; q.size = Math.max(1, r.height); });
  function aimAt(y) {
    const q = blocks.filter((o) => o.top <= y + 1).pop() || blocks[0];
    const d = y - q.top; if (q.stay === null) return lerp(q.a, q.b, clamp(d / q.size));
    const held = q.size - innerHeight; return d < held ? lerp(q.a, q.stay, clamp(d / held)) : lerp(q.stay, q.b, clamp((d - held) / innerHeight)); /* words hold still, then leave */
  }
  film.scrollFor = (s) => { const q = blocks.find((o) => s >= o.a && s <= o.b) || blocks[0]; if (q.stay === null) return q.top + ((s - q.a) / (q.b - q.a)) * q.size + 1;
    const held = q.size - innerHeight; return q.top + 1 + (s < q.stay ? ((s - q.a) / (q.stay - q.a)) * held : held + ((s - q.stay) / (q.b - q.stay)) * innerHeight); };
  const root = document.documentElement; let tone = ''; const dayNow = () => (root.classList.contains('day') ? 1 : 0);
  function frame(t, s) {
    lens.uniforms.time.value = t % 10; air.clock.value = t; air.portrait.value = tall ? 1 : 0; air.asp.value = cam.aspect; root.style.setProperty('--strong', ramp(s, 10.6, 10.9).toFixed(3)); film.s = s; day = film.day === undefined ? dayNow() : film.day;
    if (s < 0.004) opening(t); else rest(s, Math.max(0, t - HIT));
    const dark = day < 0.5 || (s < 0.004 && t < HIT + 0.9) || (s > 1.19 && s < 1.56) || (s > 6.12 && s < 6.27) || (s > 9.03 && s < 10.33);
    if (tone !== (dark ? 'dark' : 'light')) { tone = dark ? 'dark' : 'light'; root.dataset.tone = tone; }
    panels.forEach(({ el, a, b, first, cut }) => {
      const span = Math.min(0.12, (b - a) * 0.3); let o = ramp(s, a, a + span) * (1 - ramp(s, b - span * 0.7, b));
      if (cut) o = s >= a && s < b ? 1 : 0;
      if (first) o = (1 - ramp(s, 0.05, b)) * (s > 0.004 ? 1 : ramp(t, HIT + 1.2, HIT + 2.2));
      el.style.opacity = o; el.style.visibility = o > 0.01 ? 'visible' : 'hidden'; if (!first && !cut && !still0) el.style.transform = `translateY(${(1 - ramp(s, a, a + span * 1.6)) * 26}px)`;
    });
    cam.updateMatrixWorld(); const tan = Math.tan((cam.fov * Math.PI) / 360); const m = cam.matrixWorld;
    air.side.value.setFromMatrixColumn(m, 0).multiplyScalar(tan * cam.aspect); air.rise.value.setFromMatrixColumn(m, 1).multiplyScalar(tan); air.fwd.value.setFromMatrixColumn(m, 2).negate();
    const glow = air.sun.value.clone().normalize().multiplyScalar(40).add(cam.position).project(cam); lens.uniforms.sun.value.set(glow.x / 2 + 0.5, glow.y / 2 + 0.5);
    gl.setRenderTarget(target); gl.render(scene, cam); gl.setRenderTarget(null); gl.render(post, flat);
  }
  resize(); measure(); addEventListener('resize', () => { resize(); measure(); }); new ResizeObserver(measure).observe(document.body);
  window.filmFrame = frame;
  if (location.hash === '#film') return; /* stepped frame by frame when recording */

  /* calm version: one still picture per chapter */
  const poses = [0, 2, 3.8, 5.8, 7.2, 8.2, 8.9, 9.95, 11];
  let zero = performance.now(); let s = aimAt(scrollY); let moved = 0; let count = 0;
  if (still0 || s > 0.02) zero -= HIT * 1000 + 4000;
  film.replay = () => { zero = performance.now(); s = 0; };
  film.HIT = HIT; film.time = () => (performance.now() - zero) / 1000;
  ['wheel', 'touchmove', 'keydown'].forEach((e) => addEventListener(e, () => { if (film.time() < HIT && scrollY > 4) zero = performance.now() - HIT * 1000; }, { passive: true }));
  let last = 0; let slow = 0;
  (function loop() {
    requestAnimationFrame(loop);
    const now = performance.now(); const gap = now - last; last = now; if (document.hidden) return;
    let aim = aimAt(scrollY); if (still0) aim = poses.reduce((p, q) => (Math.abs(q - aim) < Math.abs(p - aim) ? q : p));
    if (Math.abs(aim - s) > 0.0005) moved = now;
    if (still0 || Math.abs(aim - s) > 1.1) s = aim; else { s += (aim - s) * (1 - Math.exp(-gap / 170)); if (Math.abs(aim - s) < 0.0005) s = aim; }
    film.day = still0 || film.day === undefined ? dayNow() : film.day + (dayNow() - film.day) * (1 - Math.exp(-gap / 320)); if (Math.abs(dayNow() - film.day) < 0.004) film.day = dayNow(); else moved = now;
    count += 1; const resting = now - moved > 900 && film.time() > HIT + 5; if (resting && count % 2) return; /* half the work while someone reads */
    if (!resting) { slow = lerp(slow, Math.min(gap, 100), 0.05); if (slow > 26 && quality > 0.45) { quality -= 0.15; slow = 0; resize(); } } /* a slower phone gets softer pixels, never a stutter */
    frame(still0 ? HIT + 5 : film.time(), s);
  }());
}());
