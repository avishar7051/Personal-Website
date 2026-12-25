import * as THREE from 'three';
import { inView } from 'motion';

const TAU = Math.PI * 2;

const fitText = (
  x: CanvasRenderingContext2D,
  word: string,
  X: number,
  Y: number,
  w: number
) => {
  const cw = x.measureText(word).width;
  if (cw > w * 1.01 && w > 0) {
    x.save();
    x.translate(X, Y);
    x.scale(w / cw, 1);
    x.fillText(word, 0, 0);
    x.restore();
  } else {
    x.fillText(word, X, Y);
  }
};

export interface ClothController {
  kick: (() => void) | null;
  dispose: () => void;
}

export function mountClothReceipt(root: HTMLElement, reducedMotion: boolean, isSoftwareGl: boolean): ClothController {
  const wrap = root.querySelector('.ticketwrap') as HTMLElement | null;
  const holder = root.querySelector('.ticketfloat') as HTMLElement | null;
  const paperEl = root.querySelector('.paper') as HTMLElement | null;
  const ticket = root.querySelector('.ticket') as HTMLElement | null;
  const stampEl = root.querySelector('.stamp') as HTMLElement | null;
  const sh = root.querySelector('.ticketshadow') as HTMLElement | null;
  const how = root.querySelector('.how') as HTMLElement | null;

  if (!wrap || !holder || !paperEl || !ticket || !stampEl || !sh || !how) {
    return { kick: null, dispose: () => {} };
  }

  const cv = document.createElement('canvas');
  cv.className = 'cloth';
  cv.setAttribute('aria-hidden', 'true');

  let r2: THREE.WebGLRenderer | null = null;
  try {
    r2 = new THREE.WebGLRenderer({ canvas: cv, antialias: !isSoftwareGl, alpha: true });
  } catch {
    r2 = null;
  }
  if (!r2) {
    return { kick: null, dispose: () => {} };
  }

  holder.appendChild(cv);
  wrap.classList.add('cloth-on');
  r2.setPixelRatio(isSoftwareGl ? 1 : Math.min(devicePixelRatio || 1, 2));
  r2.outputColorSpace = THREE.SRGBColorSpace;
  r2.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a5a4a, 0.9));
  const sun = new THREE.DirectionalLight(0xfffaf2, 1.25);
  sun.position.set(-0.45, 0.75, 1);
  scene.add(sun);
  const cam = new THREE.PerspectiveCamera(30, 1, 1, 10000);

  const tc = document.createElement('canvas');
  const tx = tc.getContext('2d');
  const tex = new THREE.CanvasTexture(tc);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = isSoftwareGl ? 1 : 4;
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    emissive: 0xffffff,
    emissiveMap: tex,
    emissiveIntensity: 0.55,
    side: THREE.DoubleSide,
    roughness: 0.9,
    metalness: 0,
    alphaTest: 0.5,
  });

  const NX = isSoftwareGl ? 12 : 16;
  const NY = isSoftwareGl ? 16 : 22;
  const S = isSoftwareGl ? 1.5 : 2;
  const PADX = 120;
  const PADB = 160;
  const TOP = 4;

  let mesh: THREE.Mesh | null = null;
  let geo: THREE.PlaneGeometry | null = null;
  let P: Float32Array;
  let Q: Float32Array;
  let R: Float32Array;
  let W = 0;
  let H = 0;
  let CW = 0;
  let CH = 0;
  let cons: number[] = [];
  let sig = '';
  let ready = false;
  let kickT = -9;

  const layout = () => {
    const w = ticket.offsetWidth;
    const h = ticket.offsetHeight;
    if (!w || !h) return false;
    const L = paperEl.offsetLeft + ticket.offsetLeft;
    const T = paperEl.offsetTop + ticket.offsetTop;
    W = w;
    H = h;
    CW = W + PADX * 2;
    CH = H + TOP + PADB;
    Object.assign(cv.style, { left: L - PADX + 'px', top: T - TOP + 'px', width: CW + 'px', height: CH + 'px' });
    r2!.setSize(CW, CH, false);
    cam.aspect = CW / CH;
    cam.position.set(0, 0, CH / 2 / Math.tan((15 * Math.PI) / 180));
    cam.updateProjectionMatrix();
    if (mesh) {
      scene.remove(mesh);
      geo?.dispose();
    }
    geo = new THREE.PlaneGeometry(W, H, NX - 1, NY - 1);
    mesh = new THREE.Mesh(geo, mat);
    scene.add(mesh);
    const n = NX * NY;
    P = new Float32Array(n * 3);
    Q = new Float32Array(n * 3);
    R = new Float32Array(n * 3);
    const dx = W / (NX - 1);
    const dy = H / (NY - 1);
    const x0 = -CW / 2 + PADX;
    const y0 = CH / 2 - TOP;
    for (let j = 0; j < NY; j++) {
      for (let i = 0; i < NX; i++) {
        const k = (j * NX + i) * 3;
        R[k] = x0 + i * dx;
        R[k + 1] = y0 - j * dy;
        R[k + 2] = 0;
      }
    }
    P.set(R);
    Q.set(R);
    cons = [];
    const add = (a: number, b: number) =>
      cons.push(a, b, Math.hypot(R[a * 3] - R[b * 3], R[a * 3 + 1] - R[b * 3 + 1]));
    for (let j = 0; j < NY; j++) {
      for (let i = 0; i < NX; i++) {
        const k = j * NX + i;
        if (i < NX - 1) add(k, k + 1);
        if (j < NY - 1) add(k, k + NX);
        if (i < NX - 1 && j < NY - 1) {
          add(k, k + NX + 1);
          add(k + 1, k + NX);
        }
        if (i < NX - 2) add(k, k + 2);
        if (j < NY - 2) add(k, k + 2 * NX);
      }
    }
    tc.width = Math.round(W * S);
    tc.height = Math.round(H * S);
    sig = '';
    return true;
  };

  const bikePath = new Path2D('M6 16h8l4-8h5l1 8M13 8h6M9 4h7v4');
  const opacityOf = (el: HTMLElement | null) => {
    let o = 1;
    for (let e = el; e && e !== ticket; e = e.parentElement) o *= +getComputedStyle(e).opacity;
    return o;
  };

  const drawTex = () => {
    if (!tx) return;
    const tr = ticket.getBoundingClientRect();
    const z = tr.width / W || 1;
    const hv = parseFloat(ticket.style.getPropertyValue('--hide'));
    const hide = isNaN(hv) ? 100 : hv;
    const cut = H * (1 - hide / 100);
    const x = tx;
    x.setTransform(S, 0, 0, S, 0, 0);
    x.clearRect(0, 0, W, H);
    x.globalAlpha = 1;
    if (cut <= 0.5) {
      tex.needsUpdate = true;
      return;
    }
    x.save();
    x.beginPath();
    x.rect(0, 0, W, cut);
    x.clip();
    const zz = 9;
    const zw = 18;
    x.beginPath();
    x.moveTo(0, 0);
    x.lineTo(W, 0);
    x.lineTo(W, H - zz);
    for (let px = W; px > 0; px -= zw) {
      x.lineTo(px - zw / 2, H);
      x.lineTo(Math.max(0, px - zw), H - zz);
    }
    x.closePath();
    x.fillStyle = '#FCFAF5';
    x.fill();
    x.save();
    x.clip();
    const g = x.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, 'rgba(60,40,20,.09)');
    g.addColorStop(0.07, 'rgba(60,40,20,0)');
    g.addColorStop(0.93, 'rgba(60,40,20,0)');
    g.addColorStop(1, 'rgba(60,40,20,.1)');
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
    x.fillStyle = 'rgba(0,0,0,.014)';
    for (let yy = 0; yy < H; yy += 3) x.fillRect(0, yy, W, 1);
    x.restore();

    const tw = document.createTreeWalker(ticket, NodeFilter.SHOW_TEXT);
    const rg = document.createRange();
    x.textBaseline = 'middle';
    for (let t = tw.nextNode(); t; t = tw.nextNode()) {
      const el = t.parentElement;
      if (!el || !t.textContent?.trim() || el.closest('.stamp')) continue;
      const op = opacityOf(el);
      if (op < 0.01) continue;
      const cs = getComputedStyle(el);
      x.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      x.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
      x.fillStyle = cs.color;
      x.globalAlpha = op;
      for (const mt of t.textContent.matchAll(/\S+/g)) {
        if (mt.index === undefined) continue;
        rg.setStart(t, mt.index);
        rg.setEnd(t, mt.index + mt[0].length);
        const r = rg.getBoundingClientRect();
        fitText(
          x,
          cs.textTransform === 'uppercase' ? mt[0].toUpperCase() : mt[0],
          (r.left - tr.left) / z,
          (r.top - tr.top + r.height / 2) / z,
          r.width / z
        );
      }
    }
    x.globalAlpha = 1;
    x.letterSpacing = '0px';

    const rel = (el: Element) => {
      const r = el.getBoundingClientRect();
      return { l: (r.left - tr.left) / z, t: (r.top - tr.top) / z, w: r.width / z, h: r.height / z };
    };
    x.setLineDash([4, 3]);
    x.lineWidth = 1.5;
    x.strokeStyle = 'rgba(36,8,5,.35)';
    ticket.querySelectorAll('.tl--rule').forEach((el) => {
      const o = opacityOf(el as HTMLElement);
      if (o < 0.01) return;
      const r = rel(el);
      x.globalAlpha = o;
      x.beginPath();
      x.moveTo(r.l, r.t + 0.75);
      x.lineTo(r.l + r.w, r.t + 0.75);
      x.stroke();
    });
    x.setLineDash([]);

    const trk = ticket.querySelector('.eta__track') as HTMLElement | null;
    if (trk) {
      const eo = opacityOf(trk);
      if (eo > 0.01) {
        x.globalAlpha = eo;
        const r = rel(trk);
        x.fillStyle = 'rgba(36,8,5,.14)';
        x.fillRect(r.l, r.t, r.w, r.h);
        const barEl = trk.querySelector('i');
        if (barEl) {
          const b = rel(barEl);
          x.fillStyle = '#C8231A';
          x.fillRect(b.l, b.t, b.w, b.h);
        }
        const bikeEl = trk.querySelector('.eta__bike');
        if (bikeEl) {
          const k = rel(bikeEl);
          x.save();
          x.translate(k.l, k.t);
          x.scale(k.w / 30, k.h / 22);
          x.strokeStyle = '#C8231A';
          x.lineWidth = 2.2;
          x.lineCap = x.lineJoin = 'round';
          x.beginPath();
          x.arc(6, 16, 4.5, 0, Math.PI * 2);
          x.stroke();
          x.beginPath();
          x.arc(24, 16, 4.5, 0, Math.PI * 2);
          x.stroke();
          x.stroke(bikePath);
          x.restore();
        }
      }
    }

    const scs = getComputedStyle(stampEl);
    const so = +scs.opacity * opacityOf(stampEl.parentElement);
    if (so > 0.01) {
      const m = scs.transform === 'none' ? new DOMMatrix() : new DOMMatrix(scs.transform);
      const w = stampEl.offsetWidth;
      const h = stampEl.offsetHeight;
      x.save();
      x.globalAlpha = so;
      x.globalCompositeOperation = 'multiply';
      x.translate(stampEl.offsetLeft + w / 2, stampEl.offsetTop + h / 2);
      x.transform(m.a, m.b, m.c, m.d, m.e, m.f);
      x.strokeStyle = scs.color;
      x.lineWidth = 3.5;
      x.beginPath();
      x.roundRect(-w / 2 + 1.75, -h / 2 + 1.75, w - 3.5, h - 3.5, 9);
      x.stroke();
      x.fillStyle = scs.color;
      x.textAlign = 'center';
      x.font = `${scs.fontWeight} ${scs.fontSize} ${scs.fontFamily}`;
      x.letterSpacing = scs.letterSpacing === 'normal' ? '0px' : scs.letterSpacing;
      const fs = parseFloat(scs.fontSize);
      const small = stampEl.querySelector('small') as HTMLElement | null;
      x.fillText('SHIPPED', 0, -h / 2 + parseFloat(scs.paddingTop) + fs * 0.5);
      if (small) {
        const ss = getComputedStyle(small);
        x.font = `${ss.fontWeight} ${ss.fontSize} ${ss.fontFamily}`;
        x.letterSpacing = ss.letterSpacing;
        x.fillText(small.textContent || '', 0, -h / 2 + small.offsetTop + small.offsetHeight / 2);
      }
      x.restore();
    }
    x.restore();
    tex.needsUpdate = true;
  };

  const ptrL = { x: 0, y: 0, on: false };
  const onPointerMove = (e: PointerEvent) => {
    const r = cv.getBoundingClientRect();
    if (!r.width) return;
    const z = r.width / CW;
    ptrL.x = (e.clientX - r.left) / z - CW / 2;
    ptrL.y = CH / 2 - (e.clientY - r.top) / z;
    ptrL.on = ptrL.x > -CW / 2 && ptrL.x < CW / 2 && ptrL.y > -CH / 2 && ptrL.y < CH / 2;
  };
  addEventListener('pointermove', onPointerMove, { passive: true });

  const step = (t: number, h: number) => {
    const k = reducedMotion ? 0.35 : 1;
    const damp = 0.962;
    const G = 180;
    const h2 = h * h;
    const kick = Math.max(0, 1 - (t - kickT) / 0.6);
    for (let j = 1; j < NY; j++) {
      const f = j / (NY - 1);
      for (let i = 0; i < NX; i++) {
        const q = (j * NX + i) * 3;
        const px = P[q];
        const py = P[q + 1];
        const pz = P[q + 2];
        const ax = (Math.sin(t * 0.62 + j * 0.3) * 272 + Math.sin(t * 1.55 + i * 0.5 + j * 0.2) * 96) * f * k;
        const ay = -G + Math.sin(t * 0.85 + i * 0.3) * 18 * f * k;
        let az =
          (Math.sin(t * 1.05 + i * 0.42 + j * 0.28) * 285 +
            Math.sin(t * 0.47 - j * 0.22 + i * 0.1) * 210 +
            Math.sin(t * 2.2 - j * 0.55 + i * 0.15) * 90) *
          f *
          k;
        az += kick * Math.sin(i * 0.9 + j * 0.6) * 900 * f;
        if (ptrL.on) {
          const d = Math.hypot(px - ptrL.x, py - ptrL.y);
          if (d < 110) {
            const s2 = 1 - d / 110;
            az -= s2 * s2 * 1400;
          }
        }
        P[q] = px + (px - Q[q]) * damp + ax * h2;
        P[q + 1] = py + (py - Q[q + 1]) * damp + ay * h2;
        P[q + 2] = pz + (pz - Q[q + 2]) * damp + az * h2;
        Q[q] = px;
        Q[q + 1] = py;
        Q[q + 2] = pz;
      }
    }
    const iters = isSoftwareGl ? 6 : 12;
    for (let it = 0; it < iters; it++) {
      for (let c = 0; c < cons.length; c += 3) {
        const a = cons[c] * 3;
        const b = cons[c + 1] * 3;
        const L = cons[c + 2];
        const dx = P[b] - P[a];
        const dy = P[b + 1] - P[a + 1];
        const dz = P[b + 2] - P[a + 2];
        const d = Math.hypot(dx, dy, dz) || 1e-6;
        const diff = (d - L) / d;
        const pa = cons[c] < NX;
        const pb = cons[c + 1] < NX;
        if (pa && pb) continue;
        const wa = pa ? 0 : pb ? 1 : 0.5;
        const wb = pb ? 0 : pa ? 1 : 0.5;
        P[a] += dx * diff * wa;
        P[a + 1] += dy * diff * wa;
        P[a + 2] += dz * diff * wa;
        P[b] -= dx * diff * wb;
        P[b + 1] -= dy * diff * wb;
        P[b + 2] -= dz * diff * wb;
      }
      for (let i = 0; i < NX * 3; i++) P[i] = R[i];
    }
  };

  let on = false;
  let raf = 0;
  let timer = 0;
  let last = 0;

  const scheduleNext = () => {
    if (!on) return;
    if (isSoftwareGl) {
      timer = window.setTimeout(() => {
        if (on) raf = requestAnimationFrame(frame);
      }, 42);
    } else {
      raf = requestAnimationFrame(frame);
    }
  };

  const frame = (now: number) => {
    const t = now / 1000;
    const dt = Math.min(1 / 30, t - (last || t));
    last = t;
    if (!ready) ready = layout();
    if (ready && geo && r2) {
      const sg = ticket.style.cssText + ticket.innerHTML;
      if (sg !== sig) {
        sig = sg;
        drawTex();
      }
      step(t, dt / 2);
      step(t + dt / 2, dt / 2);
      (geo.attributes.position.array as Float32Array).set(P);
      geo.attributes.position.needsUpdate = true;
      geo.computeVertexNormals();
      r2.render(scene, cam);
      let mx = 0;
      for (let i = 0; i < NX; i++) mx += P[((NY - 1) * NX + i) * 3] - R[((NY - 1) * NX + i) * 3];
      sh.style.transform = `translateX(${((mx / NX) * 0.8).toFixed(1)}px)`;
    }
    scheduleNext();
  };

  const onResize = () => {
    ready = false;
  };
  addEventListener('resize', onResize);

  const stopInView = inView(
    how,
    () => {
      if (!on) {
        on = true;
        last = 0;
        raf = requestAnimationFrame(frame);
      }
      return () => {
        on = false;
        cancelAnimationFrame(raf);
        clearTimeout(timer);
      };
    },
    { amount: 0 }
  );

  return {
    kick: () => {
      kickT = performance.now() / 1000;
    },
    dispose: () => {
      on = false;
      stopInView();
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      removeEventListener('pointermove', onPointerMove);
      removeEventListener('resize', onResize);
      wrap.classList.remove('cloth-on');
      geo?.dispose();
      mat.dispose();
      tex.dispose();
      r2?.dispose();
      cv.remove();
    },
  };
}

export function mountWindReviews(root: HTMLElement, reducedMotion: boolean, isSoftwareGl: boolean): () => void {
  const sec = root.querySelector('.reviews') as HTMLElement | null;
  const cards = sec ? ([...sec.querySelectorAll('.review')] as HTMLElement[]) : [];
  if (!sec || !cards.length) return () => {};

  const cv = document.createElement('canvas');
  cv.className = 'windcv';
  cv.setAttribute('aria-hidden', 'true');
  let r3: THREE.WebGLRenderer | null = null;
  try {
    r3 = new THREE.WebGLRenderer({ canvas: cv, antialias: !isSoftwareGl, alpha: true });
  } catch {
    r3 = null;
  }
  if (!r3) return () => {};

  sec.appendChild(cv);
  r3.setPixelRatio(isSoftwareGl ? 1 : Math.min(devicePixelRatio || 1, 2));
  r3.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, 1, 1, 20000);
  const S = isSoftwareGl ? 1.5 : 2;
  const TM = 18;
  const SM = 8;
  const BM = 8;
  let texOf = new Map<string, { tex: THREE.CanvasTexture; TW: number; TH: number }>();
  let CW = 0;
  let CH = 0;
  const geo = new THREE.PlaneGeometry(1, 1, isSoftwareGl ? 18 : 30, isSoftwareGl ? 12 : 20);

  const vert = `
    uniform float uTime, uPhase, uAmp, uPin, uTilt; uniform vec2 uSize;
    varying vec2 vUv; varying vec3 vN;
    vec3 disp(vec2 q){
      float top = uSize.y * 0.5 - uPin;
      float hang = clamp((top - q.y) / (uSize.y - uPin), 0.0, 1.0);
      float h = pow(hang, 1.35);
      float gust = 0.62 + 0.38 * sin(uTime * 0.63 + uPhase) * sin(uTime * 0.27 + uPhase * 2.1);
      float w1 = sin(q.x * 0.013 - uTime * 2.4 + uPhase + hang * 1.8);
      float w2 = sin(q.x * 0.027 + q.y * 0.018 - uTime * 3.6 + uPhase * 1.7);
      float w3 = sin(q.y * 0.03 - uTime * 4.4 + q.x * 0.006 + uPhase);
      float z = uAmp * h * gust * (w1 * 0.62 + w2 * 0.26 + w3 * 0.12);
      float lift = uAmp * 0.45 * h * h * gust * (0.6 + 0.4 * w1);
      float sway = 9.0 * h * sin(uTime * 1.25 + uPhase) * gust;
      return vec3(sway, lift, z);
    }
    void main(){
      vUv = uv;
      vec2 q = position.xy * uSize;
      vec3 p = vec3(q, 0.0) + disp(q);
      vec3 px = vec3(q + vec2(2.0, 0.0), 0.0) + disp(q + vec2(2.0, 0.0));
      vec3 py = vec3(q + vec2(0.0, 2.0), 0.0) + disp(q + vec2(0.0, 2.0));
      vN = normalize(cross(px - p, py - p));
      mat2 rot = mat2(cos(uTilt), sin(uTilt), -sin(uTilt), cos(uTilt));
      p.xy = rot * p.xy; vN.xy = rot * vN.xy;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    }`;

  const frag = `
    uniform sampler2D uTex; varying vec2 vUv; varying vec3 vN;
    void main(){
      vec4 c = texture2D(uTex, vUv); if (c.a < 0.02) discard;
      vec3 n = normalize(gl_FrontFacing ? vN : -vN), L = normalize(vec3(-0.35, 0.55, 0.76));
      float shade = 1.0 + (dot(n, L) - L.z) * 1.15;
      float spec = pow(max(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0), 28.0) * 0.07;
      gl_FragColor = vec4(c.rgb * shade + spec, c.a);
    }`;

  const meshes = cards.map((_c, i) => {
    const mat = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      transparent: true,
      depthTest: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTex: { value: null },
        uTime: { value: 0 },
        uPhase: { value: (i * 1.37) % TAU },
        uSize: { value: new THREE.Vector2(1, 1) },
        uPin: { value: TM },
        uAmp: { value: reducedMotion ? 10 : 34 },
        uTilt: { value: 0 },
      },
    });
    const m = new THREE.Mesh(geo, mat);
    m.frustumCulled = false;
    m.visible = false;
    scene.add(m);
    return m;
  });

  const draw = (card: HTMLElement) => {
    const qEl = card.querySelector('q');
    const key = qEl?.textContent || '';
    const cached = texOf.get(key);
    if (cached) return cached;

    const cr = card.getBoundingClientRect();
    const W = card.offsetWidth || 300;
    const H = card.offsetHeight || 200;
    const z = cr.width / W || 1;
    const TW = W + SM * 2;
    const TH = H + TM + BM;
    const c = document.createElement('canvas');
    c.width = Math.round(TW * S);
    c.height = Math.round(TH * S);
    const x = c.getContext('2d');
    if (x) {
      x.scale(S, S);
      x.translate(SM, TM);
      x.save();
      x.beginPath();
      x.roundRect(0, 0, W, H, 4);
      x.fillStyle = '#FFF9EF';
      x.fill();
      x.clip();
      const g = x.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, 'rgba(255,255,255,.6)');
      g.addColorStop(0.3, 'rgba(255,255,255,0)');
      x.fillStyle = g;
      x.fillRect(0, 0, W, H);
      x.fillStyle = 'rgba(0,0,0,.014)';
      for (let yy = 0; yy < H; yy += 3) x.fillRect(0, yy, W, 1);
      x.restore();

      const av = card.querySelector('.review__av') as HTMLElement | null;
      if (av) {
        const ar = av.getBoundingClientRect();
        x.fillStyle = getComputedStyle(av).backgroundColor;
        x.beginPath();
        x.arc((ar.left - cr.left + ar.width / 2) / z, (ar.top - cr.top + ar.height / 2) / z, ar.width / 2 / z, 0, TAU);
        x.fill();
      }
      const tw = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
      const rg = document.createRange();
      x.textBaseline = 'middle';
      for (let t = tw.nextNode(); t; t = tw.nextNode()) {
        if (!t.textContent?.trim() || !t.parentElement) continue;
        const cs = getComputedStyle(t.parentElement);
        x.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        x.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
        x.fillStyle = cs.color;
        x.globalAlpha = +cs.opacity;
        const up = cs.textTransform === 'uppercase';
        for (const mt of t.textContent.matchAll(/\S+/g)) {
          if (mt.index === undefined) continue;
          rg.setStart(t, mt.index);
          rg.setEnd(t, mt.index + mt[0].length);
          const r = rg.getBoundingClientRect();
          fitText(x, up ? mt[0].toUpperCase() : mt[0], (r.left - cr.left) / z, (r.top - cr.top + r.height / 2) / z, r.width / z);
        }
      }
      x.globalAlpha = 1;
      x.letterSpacing = '0px';
      x.save();
      x.translate(W / 2, 1);
      x.rotate((-3 * Math.PI) / 180);
      x.shadowColor = 'rgba(36,8,5,.18)';
      x.shadowBlur = 3;
      x.shadowOffsetY = 1;
      x.beginPath();
      x.moveTo(-42, -12);
      for (let k = 0; k <= 6; k++) x.lineTo(42 - (k % 2) * 3, -12 + k * 4);
      for (let k = 0; k <= 6; k++) x.lineTo(-42 + (k % 2) * 3, 12 - k * 4);
      x.closePath();
      x.fillStyle = 'rgba(250,244,226,.82)';
      x.fill();
      x.restore();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.NoColorSpace;
    tex.anisotropy = isSoftwareGl ? 1 : 4;
    const v = { tex, TW, TH };
    texOf.set(key, v);
    return v;
  };

  const rows = [...sec.querySelectorAll('.rrow')] as HTMLElement[];
  interface CardMeta {
    rowIdx: number;
    relX: number;
    relY: number;
    width: number;
    height: number;
    tiltRad: number;
  }
  let cardMeta: CardMeta[] = [];

  const layout = () => {
    CW = sec.clientWidth;
    CH = sec.clientHeight;
    if (!CW || !CH || !r3) return;
    r3.setSize(CW, CH, false);
    cam.aspect = CW / CH;
    cam.position.set(0, 0, CH / 2 / Math.tan((15 * Math.PI) / 180));
    cam.updateProjectionMatrix();

    const rowRects = rows.map((row) => row.getBoundingClientRect());
    cardMeta = cards.map((card) => {
      const row = card.closest('.rrow') as HTMLElement | null;
      const rowIdx = Math.max(0, rows.indexOf(row || rows[0]));
      const rr = rowRects[rowIdx];
      const cr = card.getBoundingClientRect();
      const tiltDeg = parseFloat(getComputedStyle(card).getPropertyValue('--tilt')) || 0;
      return {
        rowIdx,
        relX: rr ? cr.left - rr.left : 0,
        relY: rr ? cr.top - rr.top : 0,
        width: cr.width,
        height: cr.height,
        tiltRad: (-tiltDeg * Math.PI) / 180,
      };
    });
  };

  let on = false;
  let raf = 0;
  let timer = 0;
  let stopInView: (() => void) | null = null;
  let disposed = false;

  const scheduleNext = () => {
    if (!on) return;
    if (isSoftwareGl) {
      timer = window.setTimeout(() => {
        if (on) raf = requestAnimationFrame(frame);
      }, 42);
    } else {
      raf = requestAnimationFrame(frame);
    }
  };

  const frame = (now: number) => {
    if (!r3 || disposed) return;
    if (!cardMeta.length) layout();
    const t = now / 1000;
    const sr = cv.getBoundingClientRect();
    const rowRects = rows.map((row) => row.getBoundingClientRect());

    for (let i = 0; i < cards.length; i++) {
      const card = cards[i];
      const m = meshes[i];
      const meta = cardMeta[i];
      if (!meta) continue;
      const rr = rowRects[meta.rowIdx];
      if (!rr) continue;
      const left = rr.left + meta.relX;
      const top = rr.top + meta.relY;
      const right = left + meta.width;
      const bottom = top + meta.height;

      if (right < sr.left - 60 || left > sr.right + 60 || bottom < sr.top - 60 || top > sr.bottom + 60) {
        m.visible = false;
        continue;
      }
      const d = draw(card);
      const u = (m.material as THREE.ShaderMaterial).uniforms;
      u.uTex.value = d.tex;
      u.uSize.value.set(d.TW, d.TH);
      u.uTime.value = t;
      u.uTilt.value = meta.tiltRad;
      const cx = left - sr.left + meta.width / 2;
      const cy = top - sr.top - TM + d.TH / 2;
      m.position.set(cx - CW / 2, CH / 2 - cy, 0);
      m.visible = true;
    }
    r3.render(scene, cam);
    scheduleNext();
  };

  const onResize = () => {
    texOf.forEach((v) => v.tex.dispose());
    texOf = new Map();
    layout();
  };

  document.fonts.ready.then(() => {
    if (disposed) return;
    layout();
    sec.classList.add('wind-on');
    addEventListener('resize', onResize);
    stopInView = inView(
      sec,
      () => {
        if (!on) {
          on = true;
          raf = requestAnimationFrame(frame);
        }
        return () => {
          on = false;
          cancelAnimationFrame(raf);
          clearTimeout(timer);
        };
      },
      { amount: 0 }
    );
  });

  return () => {
    disposed = true;
    on = false;
    stopInView?.();
    cancelAnimationFrame(raf);
    clearTimeout(timer);
    removeEventListener('resize', onResize);
    sec.classList.remove('wind-on');
    texOf.forEach((v) => v.tex.dispose());
    meshes.forEach((m) => (m.material as THREE.Material).dispose());
    geo.dispose();
    r3?.dispose();
    cv.remove();
  };
}
