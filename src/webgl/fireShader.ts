import * as THREE from 'three';

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const NOISE = `
  vec2 h2(vec2 p){ p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
    return -1.0 + 2.0 * fract(sin(p) * 43758.5453123); }
  float snoise(vec2 p){
    const float K1 = 0.366025404, K2 = 0.211324865;
    vec2 i = floor(p + (p.x + p.y) * K1), a = p - i + (i.x + i.y) * K2;
    float m = step(a.y, a.x); vec2 o = vec2(m, 1.0 - m);
    vec2 b = a - o + K2, c = a - 1.0 + 2.0 * K2;
    vec3 h = max(0.5 - vec3(dot(a, a), dot(b, b), dot(c, c)), 0.0);
    vec3 n = h * h * h * h * vec3(dot(a, h2(i)), dot(b, h2(i + o)), dot(c, h2(i + 1.0)));
    return dot(n, vec3(70.0));
  }
  float fbm(vec2 p){
    float f = 0.0, a = 0.5; mat2 r = mat2(1.6, 1.2, -1.2, 1.6);
    for (int i = 0; i < 4; i++){ f += a * snoise(p); p = r * p; a *= 0.5; }
    return f;
  }
  float fbm3(vec2 p){
    float f = 0.0, a = 0.5; mat2 r = mat2(1.6, 1.2, -1.2, 1.6);
    for (int i = 0; i < 3; i++){ f += a * snoise(p); p = r * p; a *= 0.5; }
    return f;
  }`;

const fireVert = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

const fireFrag = `
  precision highp float;
  uniform sampler2D uMask, uEnv;
  uniform float uTime, uIgnite, uReveal, uHeat, uWind, uAspect, uSpanB, uSpanH, uFill, uBurn;
  uniform vec2 uExt; uniform vec3 uLight;
  varying vec2 vUv;
  ${NOISE}
  const vec3 CHAR = vec3(0.30, 0.03, 0.02);
  const vec3 DEEP = vec3(0.52, 0.06, 0.035);
  const vec3 RED  = vec3(0.784, 0.137, 0.102);
  const vec3 ORNG = vec3(0.97, 0.36, 0.07);
  const vec3 AMBR = vec3(1.0, 0.56, 0.12);
  const vec3 GOLD = vec3(1.0, 0.78, 0.32);
  const vec3 HOT  = vec3(1.0, 0.95, 0.80);
  vec3 heatRamp(float x){
    x = clamp(x, 0.0, 1.0);
    vec3 c = mix(DEEP, RED, smoothstep(0.0, 0.2, x));
    c = mix(c, ORNG, smoothstep(0.2, 0.46, x));
    c = mix(c, AMBR, smoothstep(0.46, 0.66, x));
    c = mix(c, GOLD, smoothstep(0.66, 0.86, x));
    return mix(c, HOT, smoothstep(0.86, 1.0, x));
  }
  void main(){
    vec2 uv = vUv;
    float t = uTime;
    vec2 ruv = uv + vec2(0.0, (1.0 - uReveal) * uSpanH * 1.05);
    float clipLine = mix(step(uSpanB, uv.y), 1.0, step(0.999, uReveal));

    vec2 p = vec2(uv.x * uAspect, uv.y) / max(uSpanH, 0.05);
    float lift = max(uv.y - uSpanB, 0.0) / max(uSpanH, 0.05);

    vec2 fp = p * vec2(1.5, 0.85);
    vec2 w = vec2(fbm3(fp * 1.05 + vec2(0.0, -t * 0.32)),
                  fbm3(fp * 1.05 + vec2(4.3, -t * 0.38)));
    float turb = fbm(fp * 2.1 + w * 1.4 + vec2(0.0, -t * 0.78));
    float fine = snoise(vec2(p.x * 6.5, p.y * 2.8 - t * 1.5));

    float yl = (uv.y - uSpanB) / max(uSpanH, 0.05);
    float fn = fbm3(vec2(p.x * 1.6, p.y * 1.2 - t * 0.7)) * 0.2 + snoise(vec2(p.x * 7.0, t * 2.6)) * 0.035;
    float run = uIgnite * 1.5 - 0.12 - (clamp(yl, -0.2, 1.0) * 1.0 + fn);
    float lit = smoothstep(0.0, 0.12, run);
    float scorch = smoothstep(-0.14, 0.0, run) * (1.0 - lit);
    float runF = uIgnite * 3.4 - 0.25 - (max(yl, 0.0) + fn * 1.6);
    float litF = smoothstep(0.0, 0.35, runF);
    float sway = w.y * 0.12;

    vec2 off = vec2((w.x * 0.09 + sway * lift - uWind * lift * 0.3) * uSpanH / uAspect,
                    -(0.07 + 0.06 * (turb * 0.5 + 0.5)) * uSpanH);
    vec4 envT = texture2D(uEnv, ruv + off);
    float below = smoothstep(uSpanB - uSpanH * 0.12, uSpanB + uSpanH * 0.05, uv.y);
    float env = max(envT.r, smoothstep(0.04, 0.55, envT.g) * (0.55 + 0.45 * below));

    float erode = 0.13 + lift * 0.62;
    float flame = env * (1.0 + uHeat * 0.3) + turb * 0.56 + fine * 0.08 - erode;
    flame = clamp(flame / 0.72, 0.0, 1.0);
    float breathe = 0.92 + 0.08 * snoise(vec2(t * 0.35, 3.7));
    float flick = 0.9 + 0.1 * snoise(vec2(p.x * 1.2, t * 2.4));
    float gflick = 0.93 + 0.07 * snoise(vec2(t * 1.7, 9.1)) + 0.04 * snoise(vec2(t * 5.3, 2.4));

    vec2 wB = vec2(fbm3(fp * 0.8 + vec2(7.1, -t * 0.24)), fbm3(fp * 0.8 + vec2(2.2, -t * 0.29)));
    float turbB = fbm(fp * 1.55 + wB * 1.5 + vec2(3.0, -t * 0.58));
    vec2 offB = vec2((wB.x * 0.14 - uWind * lift * 0.22) * uSpanH / uAspect, -(0.1 + 0.08 * (turbB * 0.5 + 0.5)) * uSpanH);
    vec4 eB = texture2D(uEnv, ruv + offB);
    float envB = max(eB.r, smoothstep(0.03, 0.5, eB.g) * (0.55 + 0.45 * below));
    float flameB = clamp((envB * (1.14 + uHeat * 0.35) + turbB * 0.62 - (0.08 + lift * 0.46)) / 0.8, 0.0, 1.0);
    flameB *= smoothstep(1.0, 0.72, uv.y) * litF * gflick;
    float bodyB = smoothstep(0.12, 0.34, flameB);
    vec3 colB = mix(DEEP, heatRamp(flameB * 0.72), 0.75);

    float castL = smoothstep(0.02, 0.7, max(envT.g, envT.r * 0.6)) * litF * gflick;
    float castA = castL * 0.2 * (1.0 - bodyB);
    flame *= breathe * flick * gflick * smoothstep(1.0, 0.78, uv.y) * litF;

    float temp = clamp(flame * (1.3 - lift * 0.62), 0.0, 1.0);
    float body = smoothstep(0.1, 0.32, flame);
    float glow = smoothstep(0.0, 0.26, flame) * 0.26;
    vec3 fCol = mix(mix(DEEP, ORNG, temp * 0.8), heatRamp(temp), body);
    float fA = max(body, glow) * clipLine;

    float sm = (w.y * 0.6 + turb * 0.4) * 0.5 + 0.5;
    float smokeA = smoothstep(0.03, 0.3, env) * (1.0 - body) * smoothstep(0.45, 1.2, lift)
                 * smoothstep(0.5, 0.85, sm) * 0.13 * litF * smoothstep(1.0, 0.72, uv.y) * clipLine;
    vec3 smokeCol = vec3(0.32, 0.22, 0.18);

    float m = texture2D(uMask, ruv).r * clipLine;
    float bn = fbm3(p * 2.4 + vec2(0.0, -t * 0.15)) * 0.5 + 0.5;
    float bField = (1.0 - clamp(yl, 0.0, 1.0)) * 0.62 + bn * 0.38;
    float dB = bField - (uBurn * 1.3 - 0.25);
    float alive = smoothstep(-0.01, 0.01, dB);
    float emberB = (1.0 - smoothstep(0.0, 0.045, dB)) * alive;
    float charB = (1.0 - smoothstep(0.045, 0.11, dB)) * alive * (1.0 - emberB);
    float e1 = 0.0032;
    float inner = min(min(texture2D(uMask, ruv + vec2(e1 / uAspect, 0.0)).r, texture2D(uMask, ruv - vec2(e1 / uAspect, 0.0)).r),
                      min(texture2D(uMask, ruv + vec2(0.0, e1)).r, texture2D(uMask, ruv - vec2(0.0, e1)).r));
    float rim = clamp(m - inner, 0.0, 1.0);

    float ext = 0.0, extK = 0.0;
    for (int k = 1; k <= 9; k++){
      float fk = float(k);
      float mk = texture2D(uMask, ruv + vec2(uExt.x * fk / uAspect, uExt.y * fk)).r;
      if (mk > ext){ ext = mk; extK = fk / 9.0; }
    }
    ext *= clipLine * alive;
    float e2 = 0.006;
    float gx = texture2D(uMask, ruv + vec2(e2 / uAspect, 0.0)).r - texture2D(uMask, ruv - vec2(e2 / uAspect, 0.0)).r;
    float gy = texture2D(uMask, ruv + vec2(0.0, e2)).r - texture2D(uMask, ruv - vec2(0.0, e2)).r;
    vec3 nrm = normalize(vec3(-gx, -gy, 0.55));
    float lamb = dot(nrm, normalize(uLight));
    float bevel = clamp(lamb, 0.0, 1.0);

    vec2 lp = p * 3.4;
    float churn = fbm(lp + w * 0.9 + vec2(0.0, -t * 1.2));
    float lick = snoise(vec2(p.x * 9.0, p.y * 4.0 - t * 3.0));
    float fireIn = clamp((0.64 + churn * 0.44 + lick * 0.12 + uHeat * 0.12) * gflick, 0.0, 1.0);
    fireIn = mix(fireIn * 0.72, fireIn, smoothstep(0.2, 0.9, inner));
    vec3 inCol = heatRamp(fireIn);

    vec3 glass = mix(RED, CHAR, scorch * 0.85);
    float glassA = 1.0;
    float seamF = smoothstep(0.0, 0.05, run) * (1.0 - smoothstep(0.05, 0.16, run));
    inCol = mix(inCol, HOT, seamF * 0.85);
    float filled = max(lit, seamF);
    vec3 letter = mix(glass, inCol, filled);
    float letA = mix(glassA, 0.97, filled);
    letter = mix(letter, mix(CHAR, DEEP, 0.35), rim);
    letA = max(letA, rim * 0.95);
    letter = mix(letter, HOT, seamF * (1.0 - lit) * 0.6);
    letter *= 0.72 + 0.5 * bevel;
    letter = mix(letter, vec3(1.0, 0.95, 0.85), smoothstep(0.9, 1.0, bevel) * 0.35 * (1.0 - rim));
    m *= letA;
    letter = mix(letter, CHAR * 0.7, charB * 0.85);
    letter = mix(letter, mix(ORNG, HOT, emberB * 0.7), emberB);
    m *= alive;

    float under = smoothstep(uSpanB - uSpanH * 0.02, uSpanB + uSpanH * 0.1, uv.y);
    float edge = smoothstep(0.0, 0.06, uv.x) * smoothstep(1.0, 0.94, uv.x) * smoothstep(0.96, 0.8, uv.y);
    float keep = under * edge;
    castA *= keep; smokeA *= keep; fA *= keep; bodyB *= keep;
    fA *= 1.0 - uBurn * 0.85; bodyB *= 1.0 - uBurn * 0.85; castA *= 1.0 - uBurn;
    vec3 acc = vec3(1.0, 0.62, 0.3) * castA; float a = castA;
    acc = smokeCol * smokeA + acc * (1.0 - smokeA); a = smokeA + a * (1.0 - smokeA);
    float bA = bodyB * clipLine * 0.9 * (1.0 - step(0.5, m));
    acc = colB * bA + acc * (1.0 - bA); a = bA + a * (1.0 - bA);
    float fa = fA * (1.0 - m);
    acc = fCol * fa + acc * (1.0 - fa); a = fa + a * (1.0 - fa);
    float sideA = ext * (1.0 - step(0.5, m));
    vec3 side = mix(mix(DEEP, CHAR, 0.3), CHAR * 0.6, extK);
    side = mix(side, mix(RED, ORNG, 0.5), lit * (1.0 - extK) * 0.55);
    acc = side * sideA + acc * (1.0 - sideA); a = sideA + a * (1.0 - sideA);
    acc = letter * m + acc * (1.0 - m); a = m + a * (1.0 - m);
    gl_FragColor = vec4(acc / max(a, 1e-4), clamp(a, 0.0, 1.0));
  }`;

const sparkVert = `attribute float aLife; attribute float aSize; uniform float uPix, uT; varying float vLife, vFl;
  void main(){ vLife = aLife; vFl = 0.65 + 0.35 * sin(uT * (9.0 + aSize * 3.0) + aSize * 17.0);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * 2.2 * uPix * (0.35 + 0.65 * aLife); }`;

const sparkFrag = `precision mediump float; varying float vLife, vFl;
  void main(){
    float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard;
    float core = smoothstep(0.42, 0.0, r), halo = smoothstep(1.0, 0.3, r) * 0.28;
    vec3 c = mix(vec3(0.62, 0.1, 0.06), vec3(1.0, 0.6, 0.16), vLife);
    c = mix(c, vec3(1.0, 0.95, 0.78), core * vLife * vFl);
    gl_FragColor = vec4(c, (core + halo) * smoothstep(0.0, 0.3, vLife) * vFl);
  }`;

export interface PointerState {
  x: number;
  y: number;
  vx: number;
  wind: number;
  active: boolean;
}

export class FireText {
  el: HTMLElement;
  key: string;
  probe: Element | null;
  ignite = 0;
  reveal = 1;
  fill = 1;
  heat = 0;
  boost = 0;
  visible = false;
  burn = 0;
  burnS = 0;
  tilt = { x: 0, y: 0 };
  flareT = -9;
  burstN = 0;
  pad: { x: number; t: number; b: number; W: number; H: number } | null = null;
  layout: { pageLeft: number; pageTop: number; width: number; height: number; inHeroCenter: boolean } | null = null;
  uniforms: {
    uMask: { value: THREE.Texture | null };
    uEnv: { value: THREE.Texture | null };
    uTime: { value: number };
    uIgnite: { value: number };
    uReveal: { value: number };
    uHeat: { value: number };
    uWind: { value: number };
    uAspect: { value: number };
    uSpanB: { value: number };
    uSpanH: { value: number };
    uFill: { value: number };
    uBurn: { value: number };
    uExt: { value: THREE.Vector2 };
    uLight: { value: THREE.Vector3 };
  };
  mesh: THREE.Mesh;
  N: number;
  sp: {
    x: Float32Array;
    y: Float32Array;
    vx: Float32Array;
    vy: Float32Array;
    life: Float32Array;
    max: Float32Array;
    seed: Float32Array;
  };
  sparks: THREE.Points;
  edges: number[] = [];
  spawnAcc = 0;
  dpr: number;
  scene: THREE.Scene;

  constructor(
    el: HTMLElement,
    scene: THREE.Scene,
    dpr: number,
    { sparks = 70 }: { sparks?: number } = {}
  ) {
    this.el = el;
    this.key = el.dataset.fire || '';
    this.scene = scene;
    this.dpr = dpr;
    this.probe = el.parentElement?.querySelector('.bl') || null;
    this.uniforms = {
      uMask: { value: null },
      uEnv: { value: null },
      uTime: { value: 0 },
      uIgnite: { value: 0 },
      uReveal: { value: 1 },
      uHeat: { value: 0 },
      uWind: { value: 0 },
      uAspect: { value: 1 },
      uSpanB: { value: 0.1 },
      uSpanH: { value: 0.5 },
      uFill: { value: 1 },
      uBurn: { value: 0 },
      uExt: { value: new THREE.Vector2(-0.0021, 0.0034) },
      uLight: { value: new THREE.Vector3(-0.45, 0.6, 0.66) },
    };
    this.mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShaderMaterial({
        uniforms: this.uniforms,
        vertexShader: fireVert,
        fragmentShader: fireFrag,
        transparent: true,
        depthTest: false,
        depthWrite: false,
      })
    );
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    scene.add(this.mesh);

    this.N = sparks;
    this.sp = {
      x: new Float32Array(sparks),
      y: new Float32Array(sparks),
      vx: new Float32Array(sparks),
      vy: new Float32Array(sparks),
      life: new Float32Array(sparks),
      max: new Float32Array(sparks),
      seed: new Float32Array(sparks),
    };
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(sparks * 3), 3));
    g.setAttribute('aLife', new THREE.BufferAttribute(new Float32Array(sparks), 1));
    const sizes = new Float32Array(sparks);
    for (let i = 0; i < sparks; i++) {
      sizes[i] = 1.4 + Math.pow(Math.random(), 2.2) * 4.2;
      this.sp.seed[i] = Math.random() * 100;
    }
    g.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    this.sparks = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        uniforms: { uPix: { value: dpr }, uT: { value: 0 } },
        vertexShader: sparkVert,
        fragmentShader: sparkFrag,
        transparent: true,
        depthTest: false,
        depthWrite: false,
      })
    );
    this.sparks.frustumCulled = false;
    this.sparks.visible = false;
    scene.add(this.sparks);
  }

  measureLayout(heroCenterShiftY = 0) {
    const r = this.el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) {
      this.layout = null;
      return;
    }
    const inHeroCenter = Boolean(this.el.closest('.hero__center'));
    this.layout = {
      pageLeft: r.left + window.scrollX,
      pageTop: r.top + window.scrollY - (inHeroCenter ? heroCenterShiftY : 0),
      width: r.width,
      height: r.height,
      inHeroCenter,
    };
  }

  build(heroCenterShiftY = 0) {
    const r = this.el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) {
      this.pad = null;
      this.layout = null;
      this.mesh.visible = false;
      this.sparks.visible = false;
      return;
    }
    const inHeroCenter = Boolean(this.el.closest('.hero__center'));
    this.layout = {
      pageLeft: r.left + window.scrollX,
      pageTop: r.top + window.scrollY - (inHeroCenter ? heroCenterShiftY : 0),
      width: r.width,
      height: r.height,
      inHeroCenter,
    };
    const cs = getComputedStyle(this.el);
    const h = r.height;
    const padX = h * 0.34;
    const padT = h * 1.15;
    const padB = h * 0.25; // ample vertical room for mixed-case descenders ('p' in pandit)
    const W = r.width + padX * 2;
    const H = h + padT + padB;
    const sc = Math.min(2, this.dpr, 2400 / W);
    const cw = Math.max(4, Math.round(W * sc));
    const ch = Math.max(4, Math.round(H * sc));
    this.pad = { x: padX, t: padT, b: padB, W, H };

    const c = document.createElement('canvas');
    c.width = cw;
    c.height = ch;
    const x = c.getContext('2d', { willReadFrequently: true });
    if (!x) return;
    x.fillStyle = '#000';
    x.fillRect(0, 0, cw, ch);
    x.fillStyle = '#fff';
    x.font = `${cs.fontWeight} ${parseFloat(cs.fontSize) * sc}px ${cs.fontFamily}`;
    x.textBaseline = 'alphabetic';
    const baseline =
      ((this.probe ? this.probe.getBoundingClientRect().top : r.bottom - h * 0.14) - r.top + padT) * sc;
    const tn = [...this.el.childNodes].find((n) => n.nodeType === 3) as Text | undefined;
    if (!tn || !tn.textContent) return;
    const lsDom = parseFloat(cs.letterSpacing) || 0;
    for (let i = 0; i < tn.textContent.length; i++) {
      const chTxt = tn.textContent[i];
      if (!chTxt.trim()) continue;
      const rg = document.createRange();
      rg.setStart(tn, i);
      rg.setEnd(tn, i + 1);
      const cr = rg.getBoundingClientRect();
      const w = x.measureText(chTxt).width;
      const sx = clamp(((cr.width - lsDom) * sc) / Math.max(1, w), 0.45, 1.25);
      x.save();
      x.translate((cr.left - r.left + padX) * sc, baseline);
      x.scale(sx, 1);
      x.fillText(chTxt, 0, 0);
      x.restore();
    }

    const img = x.getImageData(0, 0, cw, ch).data;
    const ew = Math.ceil(cw / 2);
    const eh = Math.ceil(ch / 2);
    const env = new Float32Array(ew * eh);
    for (let yy = 0; yy < eh; yy++) {
      for (let xx = 0; xx < ew; xx++) {
        env[yy * ew + xx] = img[(Math.min(ch - 1, yy * 2) * cw + Math.min(cw - 1, xx * 2)) * 4] / 255;
      }
    }
    const halo = env.slice();
    const k = Math.exp(-1 / Math.max(2, (h * sc) / 2 * 0.42));
    for (let xx = 0; xx < ew; xx++) {
      let prev = 0;
      for (let yy = eh - 1; yy >= 0; yy--) {
        const idx = yy * ew + xx;
        const v = Math.max(env[idx], prev * k);
        env[idx] = v;
        prev = v;
      }
    }
    const blur = (rad: number, horiz: boolean, buf: Float32Array = env) => {
      const out = new Float32Array(buf.length);
      const n = horiz ? ew : eh;
      const m = horiz ? eh : ew;
      for (let a = 0; a < m; a++) {
        let sum = 0;
        let cnt = 0;
        const at = (b: number) => (horiz ? buf[a * ew + b] : buf[b * ew + a]);
        for (let b = -rad; b <= rad; b++) {
          if (b >= 0 && b < n) {
            sum += at(b);
            cnt++;
          }
        }
        for (let b = 0; b < n; b++) {
          out[horiz ? a * ew + b : b * ew + a] = sum / Math.max(1, cnt);
          const add = b + rad + 1;
          const rem = b - rad;
          if (add < n) {
            sum += at(add);
            cnt++;
          }
          if (rem >= 0) {
            sum -= at(rem);
            cnt--;
          }
        }
      }
      buf.set(out);
    };
    const rb = Math.max(1, Math.round(((h * sc) / 2) * 0.045));
    blur(rb, true);
    blur(Math.max(1, rb >> 1), false);
    const hr = Math.max(2, Math.round(((h * sc) / 2) * 0.07));
    for (let pass = 0; pass < 2; pass++) {
      blur(hr, true, halo);
      blur(hr, false, halo);
    }

    const ec = document.createElement('canvas');
    ec.width = ew;
    ec.height = eh;
    const ex = ec.getContext('2d');
    if (ex) {
      const eimg = ex.createImageData(ew, eh);
      for (let i = 0; i < env.length; i++) {
        const v = Math.min(255, env[i] * 255);
        const j = i * 4;
        eimg.data[j] = eimg.data[j + 2] = v;
        eimg.data[j + 1] = Math.min(255, halo[i] * 2.2 * 255);
        eimg.data[j + 3] = 255;
      }
      ex.putImageData(eimg, 0, 0);
    }

    this.edges = [];
    const st = Math.max(2, Math.round(3 * sc));
    for (let py = st * 2; py < ch; py += st) {
      for (let px = 0; px < cw; px += st) {
        if (img[(py * cw + px) * 4] > 160 && img[((py - st * 2) * cw + px) * 4] < 40) {
          this.edges.push(px / cw, py / ch);
        }
      }
    }

    this.uniforms.uMask.value?.dispose();
    this.uniforms.uEnv.value?.dispose();
    const mk = (cnv: HTMLCanvasElement) => {
      const tx = new THREE.CanvasTexture(cnv);
      tx.colorSpace = THREE.NoColorSpace;
      tx.minFilter = tx.magFilter = THREE.LinearFilter;
      tx.generateMipmaps = false;
      return tx;
    };
    this.uniforms.uMask.value = mk(c);
    this.uniforms.uEnv.value = mk(ec);
    this.uniforms.uAspect.value = W / H;
    this.uniforms.uSpanB.value = padB / H;
    this.uniforms.uSpanH.value = h / H;
  }

  burst() {
    this.flareT = performance.now() / 1000;
    this.burstN = Math.round(this.N * 0.55);
  }

  update(
    t: number,
    dt: number,
    ptr: PointerState,
    reducedMotion: boolean,
    curScrollX = window.scrollX,
    curScrollY = window.scrollY,
    heroCenterShiftY = 0
  ) {
    const p = this.pad;
    const lay = this.layout;
    if (!p || !lay || lay.width < 4 || lay.height < 4) {
      this.visible = false;
      this.mesh.visible = this.sparks.visible = false;
      return;
    }
    const rLeft = lay.pageLeft - curScrollX;
    const rTop = lay.pageTop - curScrollY + (lay.inHeroCenter ? heroCenterShiftY : 0);
    const rBottom = rTop + lay.height;
    const x0 = rLeft - p.x;
    const y0 = rTop - p.t;
    this.visible = rBottom + p.b > 0 && y0 < innerHeight && this.ignite + this.reveal + this.fill > 0.004;
    this.mesh.visible = this.sparks.visible = this.visible;
    if (!this.visible) return;

    this.mesh.position.set(x0 + p.W / 2, innerHeight - (y0 + p.H / 2), 0);
    this.mesh.scale.set(p.W, p.H, 1);

    const cx = rLeft + lay.width / 2;
    const cy = rTop + lay.height / 2;
    const d = Math.hypot((ptr.x - cx) / (lay.width * 0.7), (ptr.y - cy) / (lay.height * 1.3));
    this.heat = lerp(this.heat, Math.max(ptr.active ? clamp(1.25 - d) : 0, this.boost || 0), 0.035);

    const u = this.uniforms;
    u.uTime.value = t;
    u.uIgnite.value = this.ignite;
    u.uReveal.value = this.reveal;
    u.uFill.value = this.fill;
    const ig = this.ignite;
    const flare = ig > 0 && ig < 1 ? Math.pow(4 * ig * (1 - ig), 1.5) * 0.55 : 0;
    const stoke = Math.exp(-Math.max(0, performance.now() / 1000 - this.flareT) * 1.5) * 1.15;
    u.uHeat.value = Math.min(1.9, this.heat + flare + stoke);
    u.uWind.value = ptr.wind;

    let tx = Math.sin(t * 0.4) * 0.45;
    let ty = Math.sin(t * 0.29 + 1) * 0.3;
    if (ptr.active) {
      tx = clamp((ptr.x - cx) / (innerWidth * 0.45), -1, 1);
      ty = clamp((ptr.y - cy) / (innerHeight * 0.45), -1, 1);
    }
    if (reducedMotion) {
      tx *= 0.3;
      ty *= 0.3;
    }
    this.tilt.x = lerp(this.tilt.x, tx, 0.06);
    this.tilt.y = lerp(this.tilt.y, ty, 0.06);
    u.uExt.value.set(-0.0021 - this.tilt.x * 0.0026, 0.0034 + this.tilt.y * 0.0026);
    u.uLight.value.set(-0.45 + this.tilt.x * 0.5, 0.6 - this.tilt.y * 0.5, 0.66);
    const burnRate = this.burn < this.burnS ? 32 : 12;
    this.burnS = lerp(this.burnS, this.burn, 1 - Math.exp(-burnRate * clamp(dt, 0.001, 0.05)));
    if (this.burn <= 0.005 && this.burnS < 0.08) this.burnS = 0;
    u.uBurn.value = this.burnS;
    (this.sparks.material as THREE.ShaderMaterial).uniforms.uT.value = t;

    const s = this.sp;
    const pos = (this.sparks.geometry.attributes.position as THREE.BufferAttribute).array as Float32Array;
    const life = (this.sparks.geometry.attributes.aLife as THREE.BufferAttribute).array as Float32Array;
    const scale = lay.height / 240;
    this.spawnAcc +=
      dt *
      (reducedMotion ? 3 : 9) *
      Math.min(1, this.ignite * 1.6) *
      (1 + this.heat * 1.4 + (this.ignite > 0.02 && this.ignite < 0.95 ? 1.2 : 0) + this.burnS * 5);

    for (let i = 0; i < this.N; i++) {
      if (s.life[i] <= 0 && this.burstN > 0 && this.edges.length) {
        this.burstN--;
        const e = ((Math.random() * (this.edges.length / 2)) | 0) * 2;
        s.x[i] = x0 + this.edges[e] * p.W;
        s.y[i] = y0 + this.edges[e + 1] * p.H;
        s.vx[i] = (Math.random() - 0.5) * 300 * scale;
        s.vy[i] = -(140 + Math.random() * 260) * scale;
        s.max[i] = s.life[i] = 1.2 + Math.random() * 1.6;
      }
      if (s.life[i] <= 0 && this.spawnAcc >= 1 && this.edges.length) {
        this.spawnAcc -= 1;
        const e = ((Math.random() * (this.edges.length / 2)) | 0) * 2;
        s.x[i] = x0 + this.edges[e] * p.W;
        s.y[i] = y0 + this.edges[e + 1] * p.H;
        s.vx[i] = (Math.random() - 0.5) * 24 * scale;
        s.vy[i] = -(38 + Math.random() * 70) * scale * (1 + this.heat * 0.5);
        s.max[i] = s.life[i] = 1.4 + Math.random() * 2.2;
      }
      if (s.life[i] > 0) {
        s.life[i] -= dt;
        const ph = s.seed[i] + t * 0.9;
        s.vx[i] +=
          (Math.sin(ph * 1.7) * 46 + Math.sin(ph * 4.3 + s.y[i] * 0.02) * 30 - ptr.wind * 110) * scale * dt;
        s.vx[i] *= Math.pow(0.6, dt);
        s.vy[i] -= (14 + Math.sin(ph * 2.1) * 10) * scale * dt;
        s.x[i] += s.vx[i] * dt;
        s.y[i] += s.vy[i] * dt;
      }
      pos[i * 3] = s.x[i] + (rLeft - p.x - x0);
      pos[i * 3 + 1] = innerHeight - s.y[i];
      life[i] = Math.max(0, s.life[i] / (s.max[i] || 1));
    }
    this.spawnAcc = Math.min(this.spawnAcc, 3);
    this.sparks.geometry.attributes.position.needsUpdate = true;
    this.sparks.geometry.attributes.aLife.needsUpdate = true;
  }

  dispose() {
    this.scene.remove(this.mesh);
    this.scene.remove(this.sparks);
    this.uniforms.uMask.value?.dispose();
    this.uniforms.uEnv.value?.dispose();
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.sparks.geometry.dispose();
    (this.sparks.material as THREE.Material).dispose();
  }
}
