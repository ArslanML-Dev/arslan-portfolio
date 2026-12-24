/* One camera, one take: darkness, then light, then the work, then home.
   The opening runs on time, everything after it runs on scroll. */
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
  const light = { boxes: { value: [0, 1, 2].map(() => new T.Vector4()) }, tint: { value: [0, 1, 2].map(() => new T.Color()) }, soft: { value: 0.5 }, base: { value: 0.3 }, rim: { value: 0 }, wave: { value: 99 }, land: { value: new T.Vector3() } };
  const metal = (mirror) => new T.ShaderMaterial({
    side: T.DoubleSide, transparent: mirror, uniforms: { ...light, mirror: { value: mirror ? 1 : 0 } },
    vertexShader: 'varying vec3 P,N;void main(){P=position;N=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 P,N;uniform vec4 boxes[3];uniform vec3 tint[3];uniform float soft,mirror,base,rim,wave;uniform vec3 land;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      void main(){vec3 C=cameraPosition;if(mirror>.5)C.y=-C.y;vec3 V=normalize(P-C);vec3 M=normalize(N);if(dot(M,V)>0.)M=-M;
        M=normalize(M+vec3(n(P.xy*vec2(9.,260.))-.5,n(P.xy*vec2(7.,230.)+9.)-.5,0.)*.035);
        vec3 R=reflect(V,M);vec3 c=vec3(.006,.0055,.005);float F=.5+.5*pow(clamp(1.-abs(dot(V,M)),0.,1.),4.);vec3 L=normalize(vec3(boxes[0].xy,3.)-P);c+=vec3(1.,.72,.46)*rim*pow(clamp(1.-abs(dot(V,M)),0.,1.),2.2);c+=tint[0]*base*(.12+.88*pow(max(dot(M,L),0.),1.6));
        for(int i=0;i<3;i++){float t=(7.-P.z)/max(R.z,.02);vec2 q=P.xy+R.xy*t-boxes[i].xy;vec2 e=abs(q)-boxes[i].zw;float d=length(max(e,0.))+min(max(e.x,e.y),0.);
          c+=tint[i]*F*(smoothstep(soft*2.,-soft*2.,d)+.05*exp(-max(d,0.)*.22))*step(.02,R.z);}
        float lit=smoothstep(wave,wave-1.6,distance(P,land));c=c*lit+vec3(1.,.8,.5)*exp(-pow((distance(P,land)-wave+.5)*2.2,2.))*step(wave,20.)*.9;float a=1.;if(mirror>.5)a=.13*exp(-P.y*4.)*lit;gl_FragColor=vec4(clamp(c,0.,8.),a);}`,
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
    clock: { value: 0 }, wave: light.wave, land: light.land, amount: { value: 0 }, sun: { value: new T.Vector3(0, 0.05, -1) }, shade: { value: 0 }, portrait: { value: 0 },
    high: { value: new T.Color('#1d3558').convertSRGBToLinear() }, low: { value: new T.Color('#e39a6c').convertSRGBToLinear() }, core: { value: new T.Color('#ffdca6').convertSRGBToLinear() },
    fwd: { value: new T.Vector3() }, side: { value: new T.Vector3() }, rise: { value: new T.Vector3() },
  };
  const sky = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
    depthTest: false, depthWrite: false, uniforms: air,
    vertexShader: 'uniform vec3 fwd,side,rise;varying vec3 D;varying vec2 S;void main(){S=position.xy;D=fwd+side*S.x+rise*S.y;gl_Position=vec4(S,1.,1.);}',
    fragmentShader: `varying vec3 D;varying vec2 S;uniform vec3 sun,high,low,core;uniform float clock,amount,shade,portrait,wave;uniform vec3 land;${NOISE}
      void main(){vec3 d=normalize(D);float up=d.y;vec2 q=vec2(atan(d.x,-d.z)*2.4,up*7.);q.x+=clock*.012;
        float f=fbm(q+1.6*fbm(q*.7+clock*.018));float g=max(dot(d,normalize(sun)),0.);
        vec3 c=mix(low*.42,high,smoothstep(-.04,.2,up+(f-.5)*.34));
        c+=low*pow(g,22.)*(.1+1.2*f)*.75+core*pow(g,170.)*(.5+.9*f);
        c+=mix(low,core,.4)*smoothstep(.5,.85,f)*pow(g,5.)*.3;
        c=mix(c,mix(high*.35,low*.55,f*f*1.2),smoothstep(.02,-.16,up)*.85);
        float dark=portrait>.5?smoothstep(.35,-.55,S.y):smoothstep(.25,-.75,S.x);c*=1.-.8*shade*dark;
        vec3 o=normalize(land-cameraPosition);c*=smoothstep(wave*.2,wave*.2-.45,distance(d.xy,o.xy));gl_FragColor=vec4(c*amount,1.);}`,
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
  const load = (f) => { const t = new T.TextureLoader().load(`shots/${f}.webp`); t.anisotropy = 8; return t; };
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

  /* two small lights for the quiet moments */
  const dotTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.18, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
  const dot = (colour) => { const s = new T.Sprite(new T.SpriteMaterial({ map: dotTex, color: colour, transparent: true, blending: T.AdditiveBlending, depthTest: false })); s.visible = false; scene.add(s); return s; };
  const gold = dot('#ffc27a'); const blue = dot('#9cc2ff');
  /* the ones already waiting at the end of the page */
  const kin = [[-0.62, 0.16, 0.5], [-0.3, -0.12, 0.38], [0.02, 0.2, 0.56], [0.34, -0.06, 0.34], [0.6, 0.14, 0.44]].map(([x, y, size]) => Object.assign(dot('#ff9a48'), { spot: [x, y, size] }));

  /* ---------- the lens: motion blur, focus, bloom, grain ---------- */
  const target = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter });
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
  const reset = () => { [0, 1, 2].forEach((i) => box(i, 0, 0, 0.1, 0.1, '#000', 0)); Object.assign(lens.uniforms.pan.value, { x: 0, y: 0 }); lens.uniforms.rush.value = 0; lens.uniforms.blur.value = 0; lens.uniforms.flare.value = 0; lens.uniforms.fade.value = 1; lens.uniforms.mid.value.set(0.5, 0.5); screens.forEach((s) => { s.on = 0; }); gold.visible = blue.visible = false; light.soft.value = 0.5; light.base.value = 0.055; heaven(0); lens.uniforms.wash.value = 0; mind.real = 1; phones.forEach((q) => { q.real = 1; }); kin.forEach((q) => { q.visible = false; }); lamps.forEach((l) => { l.visible = false; }); swarm.visible = false; light.wave.value = 99; lens.uniforms.ring.value.w = 0; };
  const DAWN = air.low.value.clone(); const PALE = new T.Color('#9fc3cf').convertSRGBToLinear(); const DUSK = new T.Color('#5d78a6').convertSRGBToLinear();
  const heaven = (amount, x = 0, y = 0.05, shade = 0, rays = amount * 0.75) => { air.low.value.copy(DAWN); light.rim.value = amount * 1.3; air.amount.value = amount; air.sun.value.set(x, y, -1); air.shade.value = shade; lens.uniforms.rays.value = rays; };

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
  const home = () => { const t = Math.tan((35 * Math.PI) / 360); const d = Math.max((wide.w * (tall ? 1.14 : 1.16)) / (2 * t * cam.aspect), 3); return v(0, tall ? wide.h * 0.32 : 0.62, d); };
  const homeAt = () => v(0, tall ? wide.h * 0.36 : 0.12, 0);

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
    look(home(), homeAt());
    if (t < HIT) {
      if (t > 5.05) { /* silence, then one small light falls */
        const k = (t - 5.05) / (HIT - 5.05); const l = light.land.value; gold.visible = true; gold.material.opacity = ramp(k, 0, 0.3); light.wave.value = 0;
        gold.position.set(l.x, lerp(tall ? 3.4 : 2.5, 0.03, k ** 3), l.z); gold.scale.setScalar(0.2); lens.uniforms.pan.value.y = 0.05 * k * k;
      } else lens.uniforms.fade.value = 0;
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
    light.soft.value = 1.6; light.base.value = 0.62; heaven(ramp(k, -1.2, 2.2) * (tall ? 0.62 : 0.8) + hit * 0.2, tall ? 0.1 : 0.045, tall ? 0.15 : 0.03, 0, tall ? 0.3 : 0.6); lens.uniforms.wash.value = Math.exp(-k * 14) * 0.05;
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
      const near = ramp(e, 0.62, 0.86) * (1 - ramp(e, 0.93, 1)); lens.uniforms.rush.value = near * 0.22;
      const c = hole.clone().project(cam); if (p.z > 0.3) lens.uniforms.mid.value.set(c.x / 2 + 0.5, c.y / 2 + 0.5);
      mind.on = ramp(e, 0.6, 0.9) * 1.4; mind.real = 0; lens.uniforms.wash.value = Math.max(lens.uniforms.wash.value, ramp(e, 0.88, 1) * 0.85);
      gold.visible = true; gold.material.opacity = ramp(e, 0.2, 0.5); gold.scale.setScalar(0.2); gold.position.set(hole.x, hole.y, lerp(-2, -7, e));
    } else if (s < 4.9) {
      reset(); const m = clamp((s - 2.5) / 0.85); const go = ramp(m, 0.12, 0.86);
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
        heaven(lerp(lerp(0.04, 0.12, all), 0.85, place), lerp(0.12, -0.16, go), lerp(0.13, 0.1, go), ramp(s, 1.3, 1.7), 0.5 * place); air.low.value.lerp(PALE, go);
        lamps.forEach((l, i) => { const o = lamp[[1, 0, 2][i]] * (1 - gone) * lerp(1, 0.35, place); l.visible = o > 0; l.material.uniforms.on.value = o * 0.32; });
        mind.on = m > 0.004 ? 0 : 1.5 * (0.04 + 0.96 * all); mind.real = ramp(s, 1.3, 1.62);
      }
      if (m > 0.004 && m < 1) {
        swarm.visible = true; const un = swarm.material.uniforms; un.m.value = m; un.clock.value = k; un.alpha.value = 1 - ramp(m, 0.95, 1);
        un.scale.value = (grain * 1.5 * target.height) / (2 * Math.tan((cam.fov * Math.PI) / 360));
      }
      const f = ramp(s, 4.15, 4.9); lens.uniforms.blur.value = f * (1.6 - f) * 0.047;
      if (s >= 2.5 + 0.85) { heaven(lerp(tall ? 0.6 : 0.8, 0.42, f), -0.16, tall ? 0.06 : 0.1, 1 - f, 0.45 * (1 - f)); air.low.value.copy(PALE).lerp(DUSK, f); }
      phones.forEach((q, i) => { q.on = 0.46 * ramp(m, 0.93, 0.99) * (1 - 0.97 * ramp(s, 4.2 + i * 0.13, 4.225 + i * 0.13)); }); /* work switches off, one screen at a time */
      guide(lerp(c.x + (tall ? 1.4 : 1.7), BIO + (tall ? 1.4 : 1.9), go), lerp(c.y + 1.6, 3, go), lerp(c.z + 0.4, 0.4, go), k); gold.visible = s > 1.21;
      quiet(f, k, s);
    } else {
      reset(); guide(BIO + (tall ? 1.4 : 1.9), 3, 0.4, k); heaven(0.42 * (1 - ramp(s, 5.5, 5.8)), -0.16, 0.1, 0, 0); air.low.value.copy(DUSK);
      const d = tall ? 14.4 : 7.5 * far; look(v(BIO + Math.sin(-0.12) * d, 1.5, Math.cos(-0.12) * d), v(BIO - (tall ? 0 : 1.7 * far), tall ? -0.15 : 1.4, 0)); lens.uniforms.blur.value = 0.028;
      quiet(1 - ramp(s, 5.5, 5.75), k, s); if (s > 5.75) gold.visible = false;
    }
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
    const place = (x, y) => mid.clone().addScaledVector(right, x * (tall ? 0.8 : 1.15)).add(v(0, -1.02 + y * 0.8, 0));
    const near = ramp(s, 4.35, 5.4); const seen = s > 5.2 ? f : 1;
    kin.forEach((q, i) => {
      const [x, y, size] = q.spot; const home3 = [0, 2, 4].indexOf(i); const o = (home3 < 0 ? ramp(s, 4.8, 5.1) : ramp(s, 4.22 + home3 * 0.13, 4.3 + home3 * 0.13)) * seen; q.visible = o > 0; q.material.opacity = o * 0.7;
      q.position.copy(place(x, y + Math.sin(k * 0.5 + i * 1.7) * 0.05)); if (home3 >= 0) q.position.lerp(phones[home3].g.position.clone().add(v(0, 1.4, 0.3)), 1 - ramp(s, 4.62, 5.3)); q.scale.setScalar(size * 0.8);
    });
    gold.position.lerp(place(0.16, 0.42), near); gold.scale.setScalar(lerp(0.24, 0.3, near)); gold.material.opacity = seen;
    blue.visible = true; blue.position.copy(place(lerp(3.2, 0.44, near), lerp(1.4, 0.36, near))); blue.scale.setScalar(0.26); blue.material.opacity = f * 0.9;
  }

  /* ---------- clock ---------- */
  const panels = [...document.querySelectorAll('.panel')].map((el) => { const [a, b] = el.dataset.on.split(' ').map(Number); return { el, a, b }; });
  function frame(t, s) {
    lens.uniforms.time.value = t % 10; air.clock.value = t; air.portrait.value = tall ? 1 : 0;
    if (s < 0.004 && t < HIT + 60) opening(t); else rest(s, Math.max(0, t - HIT));
    panels.forEach(({ el, a, b }, i) => {
      let o = ramp(s, a, a + 0.16) * (1 - ramp(s, b - 0.12, b)); if (!i) o = (1 - ramp(s, 0.05, b)) * (s > 0.004 ? 1 : ramp(t, HIT + 0.7, HIT + 1.7));
      el.style.opacity = o; el.style.visibility = o > 0.01 ? 'visible' : 'hidden'; if (i) el.style.transform = `translateY(${(1 - ramp(s, a, a + 0.3)) * 26}px)`;
    });
    cam.updateMatrixWorld(); const tan = Math.tan((cam.fov * Math.PI) / 360); const m = cam.matrixWorld;
    air.side.value.setFromMatrixColumn(m, 0).multiplyScalar(tan * cam.aspect); air.rise.value.setFromMatrixColumn(m, 1).multiplyScalar(tan); air.fwd.value.setFromMatrixColumn(m, 2).negate();
    const glow = air.sun.value.clone().normalize().multiplyScalar(40).add(cam.position).project(cam); lens.uniforms.sun.value.set(glow.x / 2 + 0.5, glow.y / 2 + 0.5);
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
  let last = 0; let slow = 0;
  (function loop() {
    const now = performance.now(); slow = lerp(slow, Math.min(now - last, 100), 0.05); last = now;
    if (slow > 26 && quality > 0.5) { quality -= 0.15; slow = 0; resize(); } /* a slower phone gets softer pixels, never a stutter */
    const aim = scrollY / innerHeight; s = still ? aim : s + (aim - s) * 0.09; if (Math.abs(aim - s) < 0.0005) s = aim;
    if (!document.hidden) frame(still ? HIT + 3 : (performance.now() - zero) / 1000, s);
    requestAnimationFrame(loop);
  }());
}());
