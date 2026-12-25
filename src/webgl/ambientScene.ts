import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { PointerState } from './fireShader.ts';

const TAU = Math.PI * 2;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);

function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type PropKind =
  | 'camera'
  | 'youtube'
  | 'instagram'
  | 'facebook'
  | 'chatgpt'
  | 'claude'
  | 'vscode'
  | 'blender'
  | 'android'
  | 'laptop';

export const HERO_PROP_KINDS: readonly PropKind[] = [
  'camera',
  'youtube',
  'instagram',
  'facebook',
  'chatgpt',
  'claude',
  'vscode',
  'blender',
  'android',
  'laptop',
] as const;

interface AmbientDef {
  kind: PropKind;
  a: number;
  rx: number;
  ry: number;
  z: number;
  s: number;
  rot?: [number, number, number];
  m?: boolean;
}

const ITEMS: AmbientDef[] = [
  { kind: 'camera', a: 0.25, rx: 0.84, ry: 0.62, z: 1.0, s: 0.92, rot: [0.2, -0.38, 0.12], m: true },
  { kind: 'youtube', a: 0.88, rx: 0.86, ry: 0.68, z: 0.35, s: 0.9, rot: [0.16, 0.3, -0.08], m: true },
  { kind: 'instagram', a: 1.52, rx: 0.8, ry: 0.66, z: 1.25, s: 0.88, rot: [-0.15, 0.28, 0.1], m: true },
  { kind: 'chatgpt', a: 2.15, rx: 0.86, ry: 0.68, z: 0.2, s: 0.92, rot: [0.22, -0.25, 0.16], m: true },
  { kind: 'vscode', a: 2.78, rx: 0.84, ry: 0.62, z: 1.15, s: 0.88, rot: [-0.18, 0.4, -0.1] },
  { kind: 'claude', a: 3.42, rx: 0.86, ry: 0.6, z: -0.1, s: 0.94, rot: [0.15, -0.28, 0.18] },
  { kind: 'laptop', a: 4.05, rx: 0.84, ry: 0.64, z: 1.35, s: 0.92, rot: [0.34, -0.48, 0.08], m: true },
  { kind: 'blender', a: 4.68, rx: 0.84, ry: 0.66, z: 0.45, s: 0.9, rot: [0.18, 0.32, -0.14], m: true },
  { kind: 'android', a: 5.32, rx: 0.84, ry: 0.64, z: 1.1, s: 0.9, rot: [-0.12, -0.32, 0.08] },
  { kind: 'facebook', a: 5.95, rx: 0.86, ry: 0.62, z: 0.1, s: 0.86, rot: [0.16, -0.26, -0.12] },
];

export function getHeroItemKinds(): PropKind[] {
  return ITEMS.map((item) => item.kind);
}

function roundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const hw = w / 2;
  const hh = h / 2;
  const cr = Math.min(r, hw, hh);
  const s = new THREE.Shape();
  s.moveTo(-hw + cr, -hh);
  s.lineTo(hw - cr, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + cr);
  s.lineTo(hw, hh - cr);
  s.quadraticCurveTo(hw, hh, hw - cr, hh);
  s.lineTo(-hw + cr, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - cr);
  s.lineTo(-hw, -hh + cr);
  s.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
  return s;
}

function roundedRectPath(w: number, h: number, r: number): THREE.Path {
  const hw = w / 2;
  const hh = h / 2;
  const cr = Math.min(r, hw, hh);
  const p = new THREE.Path();
  p.moveTo(-hw + cr, -hh);
  p.lineTo(hw - cr, -hh);
  p.quadraticCurveTo(hw, -hh, hw, -hh + cr);
  p.lineTo(hw, hh - cr);
  p.quadraticCurveTo(hw, hh, hw - cr, hh);
  p.lineTo(-hw + cr, hh);
  p.quadraticCurveTo(-hw, hh, -hw, hh - cr);
  p.lineTo(-hw, -hh + cr);
  p.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
  return p;
}

export interface AmbientItemRuntime extends AmbientDef {
  obj: THREE.Object3D;
  rot: [number, number, number];
  spin: [number, number, number];
  bob: number;
  ph: number;
  delay: number;
  push: THREE.Vector2;
  pushV: THREE.Vector2;
  tiltX: number;
  tiltY: number;
}

export class AmbientScene {
  scene: THREE.Scene;
  cam: THREE.PerspectiveCamera;
  items: AmbientItemRuntime[] = [];
  start: number | null = null;
  shockAt: { x: number; y: number; done: Set<AmbientItemRuntime> } | null = null;
  FOV = 30;
  CAMZ = 16;
  private pmremTex: THREE.Texture | null = null;
  private tmpV = new THREE.Vector3();
  private smoothPtr = { x: 0, y: 0 };
  private sharedMaterials: THREE.Material[] = [];
  private sharedGeos: THREE.BufferGeometry[] = [];
  private sharedTextures: THREE.Texture[] = [];

  constructor(renderer: THREE.WebGLRenderer, isSoftwareGl: boolean) {
    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    this.pmremTex = envTarget.texture;
    this.scene.environment = this.pmremTex;
    this.scene.environmentIntensity = 0.88;
    roomEnv.dispose();
    pmrem.dispose();

    this.cam = new THREE.PerspectiveCamera(this.FOV, innerWidth / Math.max(1, innerHeight), 0.1, 100);
    this.cam.position.set(0, 0, this.CAMZ);

    const key = new THREE.DirectionalLight(0xfff5e8, 2.35);
    key.position.set(-5, 7, 9);
    const rim = new THREE.DirectionalLight(0xffba92, 1.45);
    rim.position.set(7, -3, -5);
    this.scene.add(key, rim, new THREE.HemisphereLight(0xfff8ef, 0xd8b899, 0.62));

    const maxAniso = isSoftwareGl ? 1 : Math.min(4, renderer.capabilities.getMaxAnisotropy());
    const seg = isSoftwareGl ? 14 : 24;

    // Shared materials
    const darkInkMat = new THREE.MeshPhysicalMaterial({
      color: 0x210906,
      roughness: 0.28,
      metalness: 0.22,
      clearcoat: 0.72,
      clearcoatRoughness: 0.18,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd09a4e,
      roughness: 0.28,
      metalness: 0.72,
    });
    const brushedMetalMat = new THREE.MeshStandardMaterial({
      color: 0xd9d2c7,
      roughness: 0.26,
      metalness: 0.78,
    });
    const creamMat = new THREE.MeshPhysicalMaterial({
      color: 0xfff8ee,
      roughness: 0.24,
      metalness: 0.04,
      clearcoat: 0.65,
      clearcoatRoughness: 0.15,
    });
    const lensGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0x102238,
      roughness: 0.06,
      metalness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    });
    const youtubeRedMat = new THREE.MeshPhysicalMaterial({
      color: 0xe62117,
      roughness: 0.22,
      metalness: 0.08,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
    });
    const facebookBlueMat = new THREE.MeshPhysicalMaterial({
      color: 0x1877f2,
      roughness: 0.24,
      metalness: 0.08,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
    });
    const chatGptTealMat = new THREE.MeshPhysicalMaterial({
      color: 0x10a37f,
      roughness: 0.24,
      metalness: 0.14,
      clearcoat: 0.82,
      clearcoatRoughness: 0.14,
    });
    const claudeCoralMat = new THREE.MeshPhysicalMaterial({
      color: 0xd97757,
      roughness: 0.26,
      metalness: 0.12,
      clearcoat: 0.76,
      clearcoatRoughness: 0.18,
    });
    const vscodePrimaryMat = new THREE.MeshPhysicalMaterial({
      color: 0x007acc,
      roughness: 0.22,
      metalness: 0.18,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
    });
    const vscodeBrightMat = new THREE.MeshPhysicalMaterial({
      color: 0x29a9ff,
      roughness: 0.2,
      metalness: 0.16,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
    });
    const blenderOrangeMat = new THREE.MeshPhysicalMaterial({
      color: 0xe87d0d,
      roughness: 0.24,
      metalness: 0.1,
      clearcoat: 0.84,
      clearcoatRoughness: 0.14,
    });
    const blenderBlueMat = new THREE.MeshPhysicalMaterial({
      color: 0x265787,
      roughness: 0.16,
      metalness: 0.18,
      clearcoat: 0.92,
      clearcoatRoughness: 0.1,
    });
    const androidGreenMat = new THREE.MeshPhysicalMaterial({
      color: 0x3ddc84,
      roughness: 0.24,
      metalness: 0.1,
      clearcoat: 0.84,
      clearcoatRoughness: 0.14,
    });

    // Procedural Instagram gradient texture
    const igCanvas = document.createElement('canvas');
    igCanvas.width = igCanvas.height = 256;
    const igCtx = igCanvas.getContext('2d');
    if (igCtx) {
      const grad = igCtx.createLinearGradient(0, 256, 256, 0);
      grad.addColorStop(0.0, '#ffd600');
      grad.addColorStop(0.28, '#ff7a00');
      grad.addColorStop(0.55, '#ff0069');
      grad.addColorStop(0.82, '#d300c5');
      grad.addColorStop(1.0, '#7638fa');
      igCtx.fillStyle = grad;
      igCtx.fillRect(0, 0, 256, 256);
    }
    const igTex = new THREE.CanvasTexture(igCanvas);
    igTex.colorSpace = THREE.SRGBColorSpace;
    igTex.anisotropy = maxAniso;
    const igGradMat = new THREE.MeshPhysicalMaterial({
      map: igTex,
      roughness: 0.22,
      metalness: 0.08,
      clearcoat: 0.88,
      clearcoatRoughness: 0.12,
    });

    // Procedural Laptop screen IDE/creative workspace texture
    const scrCanvas = document.createElement('canvas');
    scrCanvas.width = 512;
    scrCanvas.height = 320;
    const sCtx = scrCanvas.getContext('2d');
    if (sCtx) {
      sCtx.fillStyle = '#140c0a';
      sCtx.fillRect(0, 0, 512, 320);

      const bgGlow = sCtx.createRadialGradient(360, 120, 20, 360, 120, 280);
      bgGlow.addColorStop(0, 'rgba(200, 35, 26, 0.28)');
      bgGlow.addColorStop(1, 'rgba(20, 12, 10, 0)');
      sCtx.fillStyle = bgGlow;
      sCtx.fillRect(0, 0, 512, 320);

      // Top window chrome dots
      ['#e62117', '#f08c2b', '#3ddc84'].forEach((col, idx) => {
        sCtx.fillStyle = col;
        sCtx.beginPath();
        sCtx.arc(24 + idx * 18, 20, 5, 0, TAU);
        sCtx.fill();
      });

      // Left sidebar
      sCtx.fillStyle = 'rgba(255, 245, 228, 0.06)';
      sCtx.fillRect(14, 38, 108, 266);

      // Stylized syntax-highlighted code lines
      const codeColors = ['#ff7a59', '#ffd166', '#3ddc84', '#56b6c2', '#fff1de'];
      for (let row = 0; row < 12; row++) {
        const y = 52 + row * 20;
        const indent = (row % 3) * 18;
        let x = 140 + indent;
        for (let segIdx = 0; segIdx < 3; segIdx++) {
          const w = 36 + ((row * 37 + segIdx * 53) % 72);
          sCtx.fillStyle = codeColors[(row + segIdx) % codeColors.length];
          sCtx.fillRect(x, y, w, 7);
          x += w + 12;
          if (x > 475) break;
        }
      }
    }
    const scrTex = new THREE.CanvasTexture(scrCanvas);
    scrTex.colorSpace = THREE.SRGBColorSpace;
    scrTex.anisotropy = maxAniso;
    const laptopScreenMat = new THREE.MeshStandardMaterial({
      map: scrTex,
      emissive: 0xffffff,
      emissiveMap: scrTex,
      emissiveIntensity: 0.58,
      roughness: 0.14,
      metalness: 0.05,
    });

    // Procedural Laptop keyboard texture
    const kbCanvas = document.createElement('canvas');
    kbCanvas.width = 512;
    kbCanvas.height = 320;
    const kbCtx = kbCanvas.getContext('2d');
    if (kbCtx) {
      kbCtx.fillStyle = '#291714';
      kbCtx.fillRect(0, 0, 512, 320);
      kbCtx.fillStyle = '#180c0a';
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 13; c++) {
          const kw = r === 4 && c === 4 ? 140 : 28;
          if (r === 4 && c > 4 && c < 9) continue;
          const kx = 28 + c * 35;
          const ky = 26 + r * 32;
          kbCtx.fillRect(kx, ky, kw, 24);
        }
      }
      kbCtx.fillStyle = '#1e100d';
      kbCtx.fillRect(160, 206, 192, 92);
    }
    const kbTex = new THREE.CanvasTexture(kbCanvas);
    kbTex.colorSpace = THREE.SRGBColorSpace;
    kbTex.anisotropy = maxAniso;
    const keyboardMat = new THREE.MeshStandardMaterial({
      map: kbTex,
      roughness: 0.52,
      metalness: 0.25,
    });

    this.sharedTextures.push(igTex, scrTex, kbTex);
    this.sharedMaterials.push(
      darkInkMat,
      brassMat,
      brushedMetalMat,
      creamMat,
      lensGlassMat,
      youtubeRedMat,
      facebookBlueMat,
      chatGptTealMat,
      claudeCoralMat,
      vscodePrimaryMat,
      vscodeBrightMat,
      blenderOrangeMat,
      blenderBlueMat,
      androidGreenMat,
      igGradMat,
      laptopScreenMat,
      keyboardMat
    );

    // ─── 1. Camera (DSLR multi-part body + brass dials + stepped barrel + sapphire lens) ───
    const camBodyGeo = new THREE.ExtrudeGeometry(roundedRectShape(0.86, 0.54, 0.08), {
      depth: 0.24,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.035,
      bevelSegments: 3,
      curveSegments: 10,
    });
    camBodyGeo.center();
    const camGripGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.52, 12);
    const camTopGeo = new THREE.BoxGeometry(0.82, 0.09, 0.26);
    const camPrismGeo = new THREE.BoxGeometry(0.28, 0.13, 0.22);
    const camShutterGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.06, 12);
    const camLensOuterGeo = new THREE.CylinderGeometry(0.21, 0.22, 0.22, seg);
    camLensOuterGeo.rotateX(Math.PI / 2);
    const camLensRingGeo = new THREE.TorusGeometry(0.205, 0.025, 10, seg);
    const camGlassGeo = new THREE.SphereGeometry(0.16, seg, 12, 0, TAU, 0, Math.PI * 0.48);
    camGlassGeo.rotateX(Math.PI / 2);
    camGlassGeo.scale(1, 1, 0.35);

    this.sharedGeos.push(
      camBodyGeo,
      camGripGeo,
      camTopGeo,
      camPrismGeo,
      camShutterGeo,
      camLensOuterGeo,
      camLensRingGeo,
      camGlassGeo
    );

    const makeCamera = () => {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(camBodyGeo, darkInkMat));
      const grip = new THREE.Mesh(camGripGeo, darkInkMat);
      grip.position.set(0.35, -0.01, 0.12);
      g.add(grip);

      const top = new THREE.Mesh(camTopGeo, brassMat);
      top.position.set(0, 0.29, 0);
      g.add(top);

      const prism = new THREE.Mesh(camPrismGeo, darkInkMat);
      prism.position.set(-0.04, 0.38, -0.01);
      g.add(prism);

      const shutter = new THREE.Mesh(camShutterGeo, youtubeRedMat);
      shutter.position.set(0.29, 0.36, 0.05);
      g.add(shutter);

      const lens = new THREE.Mesh(camLensOuterGeo, darkInkMat);
      lens.position.set(-0.04, -0.02, 0.22);
      g.add(lens);

      const ring = new THREE.Mesh(camLensRingGeo, brassMat);
      ring.position.set(-0.04, -0.02, 0.33);
      g.add(ring);

      const glass = new THREE.Mesh(camGlassGeo, lensGlassMat);
      glass.position.set(-0.04, -0.02, 0.31);
      g.add(glass);
      return g;
    };

    // ─── 2. YouTube (Beveled 3D crimson rounded pill + dark bezel + raised cream play prism) ───
    const ytBodyGeo = new THREE.ExtrudeGeometry(roundedRectShape(0.88, 0.62, 0.16), {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.045,
      bevelSegments: 4,
      curveSegments: 12,
    });
    ytBodyGeo.center();
    const ytTrimGeo = new THREE.ExtrudeGeometry(roundedRectShape(0.91, 0.65, 0.17), {
      depth: 0.05,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
      curveSegments: 12,
    });
    ytTrimGeo.center();
    const triShape = new THREE.Shape();
    triShape.moveTo(-0.11, -0.14);
    triShape.lineTo(0.16, 0);
    triShape.lineTo(-0.11, 0.14);
    triShape.closePath();
    const ytPlayGeo = new THREE.ExtrudeGeometry(triShape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 3,
    });
    ytPlayGeo.center();
    this.sharedGeos.push(ytBodyGeo, ytTrimGeo, ytPlayGeo);

    const makeYouTube = () => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(ytBodyGeo, youtubeRedMat);
      g.add(body);
      const trim = new THREE.Mesh(ytTrimGeo, darkInkMat);
      trim.position.z = -0.05;
      g.add(trim);
      const playFront = new THREE.Mesh(ytPlayGeo, creamMat);
      playFront.position.set(0.02, 0, 0.125);
      g.add(playFront);
      const playBack = new THREE.Mesh(ytPlayGeo, creamMat);
      playBack.position.set(-0.02, 0, -0.125);
      playBack.rotation.y = Math.PI;
      g.add(playBack);
      return g;
    };

    // ─── 3. Instagram (Gradient 3D squircle + raised cream bezel hoop + central glass lens + flash dot) ───
    const igShellGeo = new THREE.ExtrudeGeometry(roundedRectShape(0.76, 0.76, 0.19), {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 4,
      curveSegments: 12,
    });
    igShellGeo.center();

    const igFaceGeo = new THREE.BoxGeometry(0.72, 0.72, 0.03);
    const igOuterFrameShape = roundedRectShape(0.52, 0.52, 0.14);
    igOuterFrameShape.holes.push(roundedRectPath(0.41, 0.41, 0.095));
    const igFrameGeo = new THREE.ExtrudeGeometry(igOuterFrameShape, {
      depth: 0.045,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 2,
      curveSegments: 10,
    });
    igFrameGeo.center();
    const igLensRingGeo = new THREE.TorusGeometry(0.12, 0.026, 10, seg);
    const igGlassGeo = new THREE.CylinderGeometry(0.098, 0.098, 0.03, seg);
    igGlassGeo.rotateX(Math.PI / 2);
    const igFlashGeo = new THREE.SphereGeometry(0.036, 12, 10);
    this.sharedGeos.push(igShellGeo, igFaceGeo, igFrameGeo, igLensRingGeo, igGlassGeo, igFlashGeo);

    const makeInstagram = () => {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(igShellGeo, igGradMat));
      const frame = new THREE.Mesh(igFrameGeo, creamMat);
      frame.position.z = 0.115;
      g.add(frame);

      const lensRing = new THREE.Mesh(igLensRingGeo, creamMat);
      lensRing.position.z = 0.135;
      g.add(lensRing);

      const glass = new THREE.Mesh(igGlassGeo, lensGlassMat);
      glass.position.z = 0.128;
      g.add(glass);

      const flash = new THREE.Mesh(igFlashGeo, creamMat);
      flash.position.set(0.155, 0.155, 0.125);
      g.add(flash);

      // Subtle mirror back badge
      const backRing = new THREE.Mesh(igLensRingGeo, creamMat);
      backRing.position.z = -0.125;
      g.add(backRing);
      return g;
    };

    // ─── 4. Facebook (Cobalt-blue 3D squircle tile + raised sculpted 3D 'f' glyph) ───
    const fbBodyGeo = new THREE.ExtrudeGeometry(roundedRectShape(0.74, 0.74, 0.16), {
      depth: 0.15,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 4,
      curveSegments: 12,
    });
    fbBodyGeo.center();

    const fShape = new THREE.Shape();
    fShape.moveTo(-0.04, -0.26);
    fShape.lineTo(0.06, -0.26);
    fShape.lineTo(0.06, -0.02);
    fShape.lineTo(0.15, -0.02);
    fShape.lineTo(0.17, 0.07);
    fShape.lineTo(0.06, 0.07);
    fShape.lineTo(0.06, 0.13);
    fShape.quadraticCurveTo(0.06, 0.18, 0.12, 0.18);
    fShape.lineTo(0.18, 0.18);
    fShape.lineTo(0.18, 0.27);
    fShape.lineTo(0.09, 0.27);
    fShape.quadraticCurveTo(-0.04, 0.27, -0.04, 0.13);
    fShape.lineTo(-0.04, 0.07);
    fShape.lineTo(-0.11, 0.07);
    fShape.lineTo(-0.11, -0.02);
    fShape.lineTo(-0.04, -0.02);
    fShape.closePath();

    const fbGlyphGeo = new THREE.ExtrudeGeometry(fShape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.01,
      bevelSegments: 2,
      curveSegments: 8,
    });
    fbGlyphGeo.center();
    this.sharedGeos.push(fbBodyGeo, fbGlyphGeo);

    const makeFacebook = () => {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(fbBodyGeo, facebookBlueMat));
      const glyphFront = new THREE.Mesh(fbGlyphGeo, creamMat);
      glyphFront.position.set(0.03, -0.03, 0.12);
      g.add(glyphFront);

      const glyphBack = new THREE.Mesh(fbGlyphGeo, creamMat);
      glyphBack.position.set(-0.03, -0.03, -0.12);
      glyphBack.rotation.y = Math.PI;
      g.add(glyphBack);
      return g;
    };

    // ─── 5. ChatGPT (6 interwoven beveled 3D loop petals around hexagonal center) ───
    const petalShape = roundedRectShape(0.24, 0.44, 0.11);
    petalShape.holes.push(roundedRectPath(0.12, 0.3, 0.055));
    const gptPetalGeo = new THREE.ExtrudeGeometry(petalShape, {
      depth: 0.09,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.015,
      bevelSegments: 3,
      curveSegments: 10,
    });
    gptPetalGeo.center();
    const gptCoreRingGeo = new THREE.TorusGeometry(0.14, 0.026, 8, 6);
    this.sharedGeos.push(gptPetalGeo, gptCoreRingGeo);

    const makeChatGPT = () => {
      const g = new THREE.Group();
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * TAU;
        const arm = new THREE.Mesh(gptPetalGeo, i % 2 === 0 ? chatGptTealMat : creamMat);
        arm.position.set(Math.cos(ang) * 0.19, Math.sin(ang) * 0.19, (i % 2 === 0 ? 1 : -1) * 0.025);
        arm.rotation.z = ang + 0.52;
        arm.rotation.x = (i % 2 === 0 ? 1 : -1) * 0.14;
        g.add(arm);
      }
      g.add(new THREE.Mesh(gptCoreRingGeo, brassMat));
      return g;
    };

    // ─── 6. Claude (Anthropic 12-ray terracotta 3D starburst sculpture) ───
    const claudeHubGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.14, 16);
    claudeHubGeo.rotateX(Math.PI / 2);
    const rayShape = new THREE.Shape();
    rayShape.moveTo(-0.042, 0);
    rayShape.lineTo(0.042, 0);
    rayShape.lineTo(0.02, 0.44);
    rayShape.quadraticCurveTo(0, 0.47, -0.02, 0.44);
    rayShape.closePath();
    const claudeRayGeo = new THREE.ExtrudeGeometry(rayShape, {
      depth: 0.09,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 2,
    });
    claudeRayGeo.translate(0, 0, -0.045);
    this.sharedGeos.push(claudeHubGeo, claudeRayGeo);

    const makeClaude = () => {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(claudeHubGeo, claudeCoralMat));
      const rayAngles = [0.05, 0.58, 1.08, 1.62, 2.15, 2.66, 3.19, 3.71, 4.24, 4.78, 5.29, 5.79];
      rayAngles.forEach((ang, idx) => {
        const ray = new THREE.Mesh(claudeRayGeo, idx % 3 === 0 ? claudeCoralMat : claudeCoralMat);
        ray.rotation.z = ang;
        const lenScale = idx % 2 === 0 ? 1.02 : 0.84;
        ray.scale.set(1, lenScale, idx % 2 === 0 ? 1 : 0.85);
        g.add(ray);
      });
      return g;
    };

    // ─── 7. VS Code (Folded 3D infinity-ribbon mark in crisp azure planes) ───
    const vsSpineGeo = new THREE.ExtrudeGeometry(roundedRectShape(0.2, 0.78, 0.06), {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 3,
    });
    vsSpineGeo.center();
    const vsDiagGeo = new THREE.ExtrudeGeometry(roundedRectShape(0.76, 0.16, 0.05), {
      depth: 0.11,
      bevelEnabled: true,
      bevelThickness: 0.016,
      bevelSize: 0.016,
      bevelSegments: 3,
    });
    vsDiagGeo.center();
    this.sharedGeos.push(vsSpineGeo, vsDiagGeo);

    const makeVSCode = () => {
      const g = new THREE.Group();
      const spine = new THREE.Mesh(vsSpineGeo, vscodeBrightMat);
      spine.position.set(0.24, 0, 0.04);
      g.add(spine);

      const topDiag = new THREE.Mesh(vsDiagGeo, vscodePrimaryMat);
      topDiag.position.set(-0.04, 0.12, -0.02);
      topDiag.rotation.z = 0.68;
      g.add(topDiag);

      const botDiag = new THREE.Mesh(vsDiagGeo, vscodeBrightMat);
      botDiag.position.set(-0.04, -0.12, 0.03);
      botDiag.rotation.z = -0.68;
      g.add(botDiag);
      return g;
    };

    // ─── 8. Blender (3D Orange spoked ring + cream iris + cobalt blue pupil dome) ───
    const blenderRingGeo = new THREE.TorusGeometry(0.25, 0.072, 12, seg);
    const blenderArmGeo = new THREE.ExtrudeGeometry(roundedRectShape(0.32, 0.12, 0.05), {
      depth: 0.11,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.016,
      bevelSegments: 3,
    });
    blenderArmGeo.center();
    const blenderIrisGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.08, seg);
    blenderIrisGeo.rotateX(Math.PI / 2);
    const blenderPupilGeo = new THREE.SphereGeometry(0.115, seg, 14);
    blenderPupilGeo.scale(1, 1, 0.68);
    this.sharedGeos.push(blenderRingGeo, blenderArmGeo, blenderIrisGeo, blenderPupilGeo);

    const makeBlender = () => {
      const g = new THREE.Group();
      const ring = new THREE.Mesh(blenderRingGeo, blenderOrangeMat);
      ring.position.set(0.06, -0.04, 0);
      g.add(ring);

      const armAngles = [Math.PI * 0.8, Math.PI * 1.02, Math.PI * 1.24];
      armAngles.forEach((ang, idx) => {
        const arm = new THREE.Mesh(blenderArmGeo, blenderOrangeMat);
        arm.position.set(0.06 + Math.cos(ang) * 0.3, -0.04 + Math.sin(ang) * 0.3, (idx - 1) * 0.015);
        arm.rotation.z = ang;
        g.add(arm);
      });

      const iris = new THREE.Mesh(blenderIrisGeo, creamMat);
      iris.position.set(0.06, -0.04, 0);
      g.add(iris);

      const pupil = new THREE.Mesh(blenderPupilGeo, blenderBlueMat);
      pupil.position.set(0.06, -0.04, 0.02);
      g.add(pupil);
      return g;
    };

    // ─── 9. Android (Iconic green 3D mascot bust: dome head + antennae + eyes + torso + arms) ───
    const botHeadGeo = new THREE.SphereGeometry(0.24, seg, 14, 0, TAU, 0, Math.PI * 0.5);
    const botHeadCapGeo = new THREE.CircleGeometry(0.24, seg);
    botHeadCapGeo.rotateX(Math.PI / 2);
    const botAntGeo = new THREE.CapsuleGeometry(0.022, 0.14, 6, 8);
    const botEyeGeo = new THREE.SphereGeometry(0.026, 10, 8);
    const botTorsoGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.34, seg);
    const botTorsoCapGeo = new THREE.SphereGeometry(0.055, 10, 8);
    const botArmGeo = new THREE.CapsuleGeometry(0.05, 0.22, 6, 10);
    this.sharedGeos.push(
      botHeadGeo,
      botHeadCapGeo,
      botAntGeo,
      botEyeGeo,
      botTorsoGeo,
      botTorsoCapGeo,
      botArmGeo
    );

    const makeAndroid = () => {
      const g = new THREE.Group();
      const head = new THREE.Mesh(botHeadGeo, androidGreenMat);
      head.position.y = 0.08;
      g.add(head);

      const headCap = new THREE.Mesh(botHeadCapGeo, androidGreenMat);
      headCap.position.y = 0.08;
      g.add(headCap);

      const antL = new THREE.Mesh(botAntGeo, androidGreenMat);
      antL.position.set(-0.12, 0.34, 0);
      antL.rotation.z = 0.42;
      g.add(antL);

      const antR = new THREE.Mesh(botAntGeo, androidGreenMat);
      antR.position.set(0.12, 0.34, 0);
      antR.rotation.z = -0.42;
      g.add(antR);

      const eyeL = new THREE.Mesh(botEyeGeo, creamMat);
      eyeL.position.set(-0.095, 0.18, 0.205);
      const eyeR = new THREE.Mesh(botEyeGeo, creamMat);
      eyeR.position.set(0.095, 0.18, 0.205);
      g.add(eyeL, eyeR);

      const torso = new THREE.Mesh(botTorsoGeo, androidGreenMat);
      torso.position.y = -0.14;
      g.add(torso);

      const armL = new THREE.Mesh(botArmGeo, androidGreenMat);
      armL.position.set(-0.31, -0.11, 0);
      const armR = new THREE.Mesh(botArmGeo, androidGreenMat);
      armR.position.set(0.31, -0.11, 0);
      g.add(armL, armR);
      return g;
    };

    // ─── 10. Laptop (Sleek open 3D studio workstation with glowing code screen & keydeck) ───
    const lapBaseGeo = new THREE.BoxGeometry(0.84, 0.045, 0.56);
    const lapKeysGeo = new THREE.PlaneGeometry(0.74, 0.46);
    lapKeysGeo.rotateX(-Math.PI / 2);
    const lapLidGeo = new THREE.BoxGeometry(0.84, 0.54, 0.032);
    const lapScreenGeo = new THREE.PlaneGeometry(0.76, 0.47);
    const lapHingeGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.62, 10);
    lapHingeGeo.rotateZ(Math.PI / 2);
    this.sharedGeos.push(lapBaseGeo, lapKeysGeo, lapLidGeo, lapScreenGeo, lapHingeGeo);

    const makeLaptop = () => {
      const g = new THREE.Group();
      const base = new THREE.Mesh(lapBaseGeo, brushedMetalMat);
      base.position.set(0, -0.18, 0.12);
      g.add(base);

      const keys = new THREE.Mesh(lapKeysGeo, keyboardMat);
      keys.position.set(0, -0.156, 0.12);
      g.add(keys);

      const hinge = new THREE.Mesh(lapHingeGeo, darkInkMat);
      hinge.position.set(0, -0.16, -0.15);
      g.add(hinge);

      const lidPivot = new THREE.Group();
      lidPivot.position.set(0, -0.16, -0.15);
      lidPivot.rotation.x = -0.32;

      const lid = new THREE.Mesh(lapLidGeo, darkInkMat);
      lid.position.set(0, 0.27, 0);
      lidPivot.add(lid);

      const scr = new THREE.Mesh(lapScreenGeo, laptopScreenMat);
      scr.position.set(0, 0.27, 0.018);
      lidPivot.add(scr);

      g.add(lidPivot);
      return g;
    };

    ITEMS.forEach((it, i) => {
      let obj: THREE.Object3D;
      switch (it.kind) {
        case 'camera':
          obj = makeCamera();
          break;
        case 'youtube':
          obj = makeYouTube();
          break;
        case 'instagram':
          obj = makeInstagram();
          break;
        case 'facebook':
          obj = makeFacebook();
          break;
        case 'chatgpt':
          obj = makeChatGPT();
          break;
        case 'claude':
          obj = makeClaude();
          break;
        case 'vscode':
          obj = makeVSCode();
          break;
        case 'blender':
          obj = makeBlender();
          break;
        case 'android':
          obj = makeAndroid();
          break;
        case 'laptop':
        default:
          obj = makeLaptop();
          break;
      }

      const R = rng(99 + i);
      obj.visible = false;
      this.scene.add(obj);
      this.items.push({
        ...it,
        obj,
        rot: it.rot || [R() * 2, R() * 2, R() * 2],
        spin: [(R() - 0.5) * 0.22, (R() - 0.5) * 0.34, (R() - 0.5) * 0.16],
        bob: 0.35 + R() * 0.4,
        ph: R() * TAU,
        delay: 0.08 * i + R() * 0.15,
        push: new THREE.Vector2(),
        pushV: new THREE.Vector2(),
        tiltX: 0,
        tiltY: 0,
      });
    });
  }

  update(t: number, dt: number, heroTop: number, heroHeight: number, ptr: PointerState, navHeight: number) {
    const safeDt = clamp(dt, 0.001, 0.05);
    const aspect = innerWidth / Math.max(1, innerHeight);
    const small = innerWidth < 760;
    const sp = clamp(-heroTop / Math.max(1, heroHeight));
    this.cam.updateMatrixWorld();

    // Smooth exponential cursor damping for crisp parallax & cursor tracking
    const ptrAlpha = 1 - Math.exp(-10 * safeDt);
    const targetNormX = ptr.active ? clamp(ptr.x / Math.max(1, innerWidth), 0, 1) * 2 - 1 : 0;
    const targetNormY = ptr.active ? clamp(ptr.y / Math.max(1, innerHeight), 0, 1) * 2 - 1 : 0;
    this.smoothPtr.x += (targetNormX - this.smoothPtr.x) * ptrAlpha;
    this.smoothPtr.y += (targetNormY - this.smoothPtr.y) * ptrAlpha;

    for (const it of this.items) {
      const a = this.start === null ? 0 : clamp((t - this.start - it.delay) / 2.0);
      const e = easeOut(a);
      it.obj.visible = a > 0.001 && !(small && !it.m);
      if (!it.obj.visible) continue;

      const ang = it.a + t * 0.05 + sp * 1.5 + (1 - e) * 1.3;
      const spread = 1 + sp * 0.55 + (1 - e) * 0.9;
      const rx = (small ? 0.72 : it.rx) * spread;
      const ry = (small ? 0.74 : it.ry) * spread;
      const z = it.z + Math.sin(ang) * -1.15;
      const halfH = Math.tan((this.FOV * Math.PI) / 360) * (this.CAMZ - z);
      const halfW = halfH * aspect;
      const wpp = (2 * halfH) / Math.max(1, innerHeight);

      this.tmpV.copy(it.obj.position).project(this.cam);
      const sx = Number.isFinite(this.tmpV.x) ? ((this.tmpV.x + 1) / 2) * innerWidth : innerWidth / 2;
      const sy = Number.isFinite(this.tmpV.y) ? ((1 - this.tmpV.y) / 2) * innerHeight : innerHeight / 2;
      const dx = sx - ptr.x;
      const dy = sy - ptr.y;
      const dist = Math.hypot(dx, dy);

      // Interactive cursor repulsion when pointer passes near an object
      const R = 190;
      let fx = 0;
      let fy = 0;
      if (ptr.active && dist < R && dist > 0.01) {
        const f = (1 - dist / R) * 2.4;
        fx = (dx / dist) * f;
        fy = (-dy / dist) * f;
      }

      // Click shockwave impulse
      const sh = this.shockAt;
      if (sh && !sh.done.has(it)) {
        sh.done.add(it);
        const qx = sx - sh.x;
        const qy = sy - sh.y;
        const qd = Math.hypot(qx, qy);
        if (Number.isFinite(qd) && qd > 1) {
          const fall = Math.max(0, 1 - qd / 1100);
          it.pushV.x += (qx / qd) * 2.4 * fall;
          it.pushV.y += (-qy / qd) * 2.4 * fall;
        }
      }

      it.pushV.x += (fx - it.push.x) * 9 * safeDt;
      it.pushV.y += (fy - it.push.y) * 9 * safeDt;
      it.pushV.multiplyScalar(Math.pow(0.02, safeDt));
      it.push.x += it.pushV.x * safeDt * 6;
      it.push.y += it.pushV.y * safeDt * 6;
      if (!Number.isFinite(it.push.x + it.push.y + it.pushV.x + it.pushV.y)) {
        it.push.set(0, 0);
        it.pushV.set(0, 0);
      }

      // Depth-weighted mouse-follow parallax + subtle cursor look-at tilt
      const depthScale = (z + 4.2) / 4.2;
      const parX = this.smoothPtr.x * (small ? 0.16 : 0.72) * depthScale;
      const parY = this.smoothPtr.y * (small ? 0.14 : 0.52) * depthScale;
      const scrolled = -heroTop * wpp * (1 + z * 0.05);
      const bob = Math.sin(t * it.bob + it.ph) * (small ? 0.07 : 0.1);

      let wx: number;
      let wy: number;

      if (small) {
        // Dedicated 6-slot portrait composition (4 upper sky, 2 lower open pockets)
        // Guarantees 0 overlap with hero title, subtitle, live ticker pill, and footer stats
        let slotX = 0;
        let slotY = 0;
        switch (it.kind) {
          case 'camera':
            slotX = -0.56;
            slotY = 0.68;
            break;
          case 'youtube':
            slotX = 0.56;
            slotY = 0.68;
            break;
          case 'instagram':
            slotX = -0.46;
            slotY = 0.43;
            break;
          case 'chatgpt':
            slotX = 0.46;
            slotY = 0.43;
            break;
          case 'blender':
            slotX = 0.58;
            slotY = -0.5;
            break;
          case 'laptop':
          default:
            slotX = 0.08;
            slotY = -0.74;
            break;
        }
        const swayX = Math.cos(ang * 0.8 + it.ph) * 0.05 * halfW;
        const swayY = Math.sin(ang * 0.8 + it.ph) * 0.025 * halfH;
        wx = slotX * halfW + swayX + parX + it.push.x * wpp * 36;
        wy = slotY * halfH + swayY + bob - parY + it.push.y * wpp * 36;

        // Keep center typography/subtitle/ticker band [-0.42*halfH .. +0.34*halfH] strictly clear
        if (wy > -0.42 * halfH && wy < 0.34 * halfH) {
          wy = wy >= 0 ? 0.35 * halfH : -0.44 * halfH;
        }
      } else {
        wx = Math.cos(ang) * rx * halfW + parX + it.push.x * wpp * 60;
        wy = (-0.06 + Math.sin(ang) * ry) * halfH + bob - parY + it.push.y * wpp * 60;

        // Keep the central hero typography, subtitle, and live ticker pill clear
        const safeRx = halfW * 0.64;
        const safeRy = halfH * 0.48;
        const centerY = -0.1 * halfH;
        const normX = wx / Math.max(0.1, safeRx);
        const normY = (wy - centerY) / Math.max(0.1, safeRy);
        const eDist = Math.hypot(normX, normY);
        if (eDist < 1.0 && eDist > 0.001) {
          const pushOut = 1.0 / eDist;
          wx = normX * pushOut * safeRx;
          wy = centerY + normY * pushOut * safeRy;
        }
      }

      // Clamp comfortably inside viewport edges so 3D props aren't cropped
      const maxEdgeX = Math.max(0.42, halfW - (small ? 0.34 : 0.55));
      const topLimitY = halfH - (navHeight + (small ? 44 : 54)) * wpp;
      const botLimitY = -halfH + (small ? 0.48 : 0.56);
      wx = clamp(wx, -maxEdgeX, maxEdgeX);
      wy = clamp(wy, botLimitY, topLimitY);

      it.obj.position.set(wx, wy + scrolled, z);

      // Local pointer attraction / tilt so faces react directly to mouse movement
      const targetTiltY = clamp(-dx / Math.max(260, innerWidth * 0.35), -1, 1) * 0.52 + this.smoothPtr.x * 0.35;
      const targetTiltX = clamp(-dy / Math.max(220, innerHeight * 0.35), -1, 1) * 0.42 + this.smoothPtr.y * 0.28;
      const tiltAlpha = 1 - Math.exp(-8 * safeDt);
      it.tiltX = Number.isFinite(it.tiltX) ? it.tiltX + (targetTiltX - it.tiltX) * tiltAlpha : 0;
      it.tiltY = Number.isFinite(it.tiltY) ? it.tiltY + (targetTiltY - it.tiltY) * tiltAlpha : 0;

      it.obj.rotation.set(
        it.rot[0] + Math.sin(t * 0.7 + it.ph) * 0.12 + sp * 1.9 + it.tiltX,
        it.rot[1] + Math.sin(t * 0.55 + it.ph * 1.3) * 0.22 + sp * 1.3 + it.tiltY,
        it.rot[2] + t * it.spin[2] * 0.5
      );
      it.obj.scale.setScalar(Math.max(0.001, it.s * (small ? 0.48 : 1) * (0.2 + 0.8 * e)));
    }
  }

  dispose() {
    this.sharedGeos.forEach((g) => g.dispose());
    this.sharedMaterials.forEach((m) => m.dispose());
    this.sharedTextures.forEach((tx) => tx.dispose());
    this.pmremTex?.dispose();
  }
}
