import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { PointerState } from './fireShader.ts';

const TAU = Math.PI * 2;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);

export type NorthernKingsPropKind =
  | 'woodenMug'
  | 'sunglasses'
  | 'lantern'
  | 'helmet'
  | 'utilityKnife';

export const NORTHERN_KINGS_3D_KINDS: readonly NorthernKingsPropKind[] = [
  'woodenMug',
  'sunglasses',
  'lantern',
  'helmet',
  'utilityKnife',
] as const;

export const NORTHERN_KINGS_UNIFORM_SCALE = 0.86;

interface NorthernPropDef {
  kind: NorthernKingsPropKind;
  angle: number;
  rx: number;
  ry: number;
  z: number;
  rot: [number, number, number];
  showOnMobile: boolean;
}

const NK_ITEMS: NorthernPropDef[] = [
  { kind: 'woodenMug', angle: 0.35, rx: 0.94, ry: 0.72, z: 0.9, rot: [0.24, -0.42, 0.08], showOnMobile: true },
  { kind: 'sunglasses', angle: 1.6, rx: 0.94, ry: 0.82, z: 0.25, rot: [-0.14, 0.32, 0.12], showOnMobile: true },
  { kind: 'lantern', angle: 2.86, rx: 0.94, ry: 0.72, z: 1.15, rot: [0.16, 0.28, -0.09], showOnMobile: true },
  { kind: 'helmet', angle: 4.12, rx: 0.94, ry: 0.82, z: 0.15, rot: [0.22, -0.32, 0.1], showOnMobile: true },
  { kind: 'utilityKnife', angle: 5.38, rx: 0.94, ry: 0.74, z: 0.85, rot: [0.18, 0.26, -0.28], showOnMobile: false },
];

export function getNorthernKings3DKinds(): NorthernKingsPropKind[] {
  return NK_ITEMS.map((i) => i.kind);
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

function normalizeUniformSize(group: THREE.Group, targetRadius = 0.44): THREE.Group {
  const wrapper = new THREE.Group();
  wrapper.add(group);
  const box = new THREE.Box3().setFromObject(group);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  group.position.sub(center);

  // Average of bounding sphere radius and geometric-mean extent yields matched visual area across chunky & sleek silhouettes
  const sphereRadius = size.length() * 0.5;
  const meanDim = Math.cbrt(Math.max(0.001, size.x * size.y * size.z)) * 0.72;
  const effectiveRadius = sphereRadius * 0.65 + meanDim * 0.35;
  const factor = targetRadius / Math.max(0.001, effectiveRadius);
  wrapper.scale.setScalar(factor);
  return wrapper;
}

export interface NorthernPropRuntime extends NorthernPropDef {
  obj: THREE.Object3D;
  normFactor: number;
  spin: [number, number, number];
  bob: number;
  ph: number;
  delay: number;
  push: THREE.Vector2;
  pushV: THREE.Vector2;
  tiltX: number;
  tiltY: number;
}

export class NorthernKings3DScene {
  scene: THREE.Scene;
  cam: THREE.PerspectiveCamera;
  items: NorthernPropRuntime[] = [];
  start: number;
  shockAt: { x: number; y: number; done: Set<NorthernPropRuntime> } | null = null;
  FOV = 30;
  CAMZ = 16;

  private pmremTex: THREE.Texture | null = null;
  private tmpV = new THREE.Vector3();
  private smoothPtr = { x: 0, y: 0 };
  private sharedMaterials: THREE.Material[] = [];
  private sharedGeos: THREE.BufferGeometry[] = [];
  private sharedTextures: THREE.Texture[] = [];

  constructor(renderer: THREE.WebGLRenderer, isSoftwareGl: boolean) {
    this.start = performance.now() / 1000 - 0.15;
    this.scene = new THREE.Scene();

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    this.pmremTex = envTarget.texture;
    this.scene.environment = this.pmremTex;
    this.scene.environmentIntensity = 0.92;
    roomEnv.dispose();
    pmrem.dispose();

    this.cam = new THREE.PerspectiveCamera(this.FOV, innerWidth / Math.max(1, innerHeight), 0.1, 100);
    this.cam.position.set(0, 0, this.CAMZ);

    const key = new THREE.DirectionalLight(0xfff4e2, 2.35);
    key.position.set(-5, 7, 9);
    const rim = new THREE.DirectionalLight(0xffb48a, 1.45);
    rim.position.set(7, -3, -5);
    this.scene.add(key, rim, new THREE.HemisphereLight(0xfff8ef, 0xc7a37e, 0.68));

    const maxAniso = isSoftwareGl ? 1 : Math.min(4, renderer.capabilities.getMaxAnisotropy());
    const seg = isSoftwareGl ? 16 : 26;

    // ─── Procedural Oak / Walnut Woodgrain Texture ───
    const woodCanvas = document.createElement('canvas');
    woodCanvas.width = 256;
    woodCanvas.height = 256;
    const wCtx = woodCanvas.getContext('2d');
    if (wCtx) {
      wCtx.fillStyle = '#7b4827';
      wCtx.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 2) {
        const wave = Math.sin(y * 0.14) * 14 + Math.cos(y * 0.05) * 20;
        const shade = 92 + ((y * 17 + Math.round(wave)) % 36);
        wCtx.fillStyle = `rgb(${shade + 18}, ${Math.round(shade * 0.62)}, ${Math.round(shade * 0.34)})`;
        wCtx.fillRect(0, y, 256, 2);
      }
      for (let x = 0; x < 256; x += 28) {
        wCtx.fillStyle = 'rgba(38, 16, 6, 0.22)';
        wCtx.fillRect(x, 0, 2, 256);
      }
    }
    const woodTex = new THREE.CanvasTexture(woodCanvas);
    woodTex.colorSpace = THREE.SRGBColorSpace;
    woodTex.wrapS = THREE.RepeatWrapping;
    woodTex.wrapT = THREE.RepeatWrapping;
    woodTex.anisotropy = maxAniso;

    const woodBumpCanvas = document.createElement('canvas');
    woodBumpCanvas.width = 128;
    woodBumpCanvas.height = 128;
    const wbCtx = woodBumpCanvas.getContext('2d');
    if (wbCtx) {
      wbCtx.fillStyle = '#808080';
      wbCtx.fillRect(0, 0, 128, 128);
      for (let y = 0; y < 128; y += 3) {
        const lum = 104 + ((y * 19) % 48);
        wbCtx.fillStyle = `rgb(${lum},${lum},${lum})`;
        wbCtx.fillRect(0, y, 128, 2);
      }
    }
    const woodBumpTex = new THREE.CanvasTexture(woodBumpCanvas);
    woodBumpTex.wrapS = THREE.RepeatWrapping;
    woodBumpTex.wrapT = THREE.RepeatWrapping;
    this.sharedTextures.push(woodTex, woodBumpTex);

    // ─── Shared Materials aligned to Warm Cream / Burgundy / Copper / Olive ───
    const woodMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: woodTex,
      bumpMap: woodBumpTex,
      bumpScale: 0.015,
      roughness: 0.44,
      metalness: 0.04,
    });
    const darkTimberMat = new THREE.MeshStandardMaterial({
      color: 0x3b180e,
      roughness: 0.56,
      metalness: 0.06,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xc99247,
      roughness: 0.28,
      metalness: 0.78,
    });
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0xd8d3c9,
      roughness: 0.22,
      metalness: 0.85,
    });
    const darkInkMat = new THREE.MeshPhysicalMaterial({
      color: 0x240805,
      roughness: 0.34,
      metalness: 0.24,
      clearcoat: 0.55,
      clearcoatRoughness: 0.2,
    });
    const oliveMat = new THREE.MeshStandardMaterial({
      color: 0x3f4a36,
      roughness: 0.62,
      metalness: 0.14,
    });
    const crimsonAccentMat = new THREE.MeshPhysicalMaterial({
      color: 0xc8231a,
      roughness: 0.26,
      metalness: 0.1,
      clearcoat: 0.7,
    });
    const amberLensMat = new THREE.MeshPhysicalMaterial({
      color: 0x5c2612,
      roughness: 0.08,
      metalness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      transmission: 0.35,
      transparent: true,
      opacity: 0.88,
    });
    const warmGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0xffd59c,
      emissive: 0xff8a2b,
      emissiveIntensity: 0.42,
      roughness: 0.14,
      metalness: 0.06,
      transparent: true,
      opacity: 0.82,
    });
    const lanternFlameMat = new THREE.MeshStandardMaterial({
      color: 0xffe4a8,
      emissive: 0xff8811,
      emissiveIntensity: 1.85,
      roughness: 0.2,
    });

    this.sharedMaterials.push(
      woodMat,
      darkTimberMat,
      brassMat,
      steelMat,
      darkInkMat,
      oliveMat,
      crimsonAccentMat,
      amberLensMat,
      warmGlassMat,
      lanternFlameMat
    );

    // ─── 1. Wooden Mug (Carved Lathe Timber Body + Handle + Brass Hoops + Inner Liner) ───
    const mugPoints = [
      new THREE.Vector2(0.0, -0.34),
      new THREE.Vector2(0.24, -0.34),
      new THREE.Vector2(0.31, -0.22),
      new THREE.Vector2(0.295, 0.05),
      new THREE.Vector2(0.275, 0.32),
      new THREE.Vector2(0.245, 0.34),
      new THREE.Vector2(0.23, 0.26),
      new THREE.Vector2(0.0, 0.26),
    ];
    const mugBodyGeo = new THREE.LatheGeometry(mugPoints, seg);
    const mugRimHoopGeo = new THREE.TorusGeometry(0.282, 0.02, 10, seg);
    mugRimHoopGeo.rotateX(Math.PI / 2);
    const mugBaseHoopGeo = new THREE.TorusGeometry(0.295, 0.02, 10, seg);
    mugBaseHoopGeo.rotateX(Math.PI / 2);
    const mugCoreGeo = new THREE.CylinderGeometry(0.235, 0.22, 0.06, seg);
    const mugHandleShape = roundedRectShape(0.24, 0.44, 0.09);
    mugHandleShape.holes.push(roundedRectPath(0.14, 0.3, 0.06));
    const mugHandleGeo = new THREE.ExtrudeGeometry(mugHandleShape, {
      depth: 0.065,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.014,
      bevelSegments: 2,
    });
    mugHandleGeo.center();
    this.sharedGeos.push(mugBodyGeo, mugRimHoopGeo, mugBaseHoopGeo, mugCoreGeo, mugHandleGeo);

    const makeWoodenMug = () => {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(mugBodyGeo, woodMat));
      const topHoop = new THREE.Mesh(mugRimHoopGeo, brassMat);
      topHoop.position.y = 0.24;
      const botHoop = new THREE.Mesh(mugBaseHoopGeo, brassMat);
      botHoop.position.y = -0.2;
      const coffee = new THREE.Mesh(mugCoreGeo, darkTimberMat);
      coffee.position.y = 0.25;
      const handle = new THREE.Mesh(mugHandleGeo, woodMat);
      handle.position.set(0.32, 0.0, 0);
      g.add(topHoop, botHoop, coffee, handle);
      return normalizeUniformSize(g);
    };

    // ─── 2. Sunglasses (Dual Tortoise/Ink Rims + Brass Brow Bridge + Amber Lenses + Arms) ───
    const lensRimShape = roundedRectShape(0.34, 0.28, 0.11);
    lensRimShape.holes.push(roundedRectPath(0.26, 0.2, 0.075));
    const rimGeo = new THREE.ExtrudeGeometry(lensRimShape, {
      depth: 0.045,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 2,
    });
    rimGeo.center();
    const lensGeo = new THREE.ExtrudeGeometry(roundedRectShape(0.265, 0.205, 0.075), {
      depth: 0.016,
      bevelEnabled: false,
    });
    lensGeo.center();
    const bridgeGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.72, 10);
    bridgeGeo.rotateZ(Math.PI / 2);
    const armGeo = new THREE.BoxGeometry(0.032, 0.042, 0.56);
    const armTipGeo = new THREE.BoxGeometry(0.032, 0.09, 0.1);
    this.sharedGeos.push(rimGeo, lensGeo, bridgeGeo, armGeo, armTipGeo);

    const makeSunglasses = () => {
      const g = new THREE.Group();
      const rimL = new THREE.Mesh(rimGeo, darkInkMat);
      rimL.position.set(-0.21, -0.02, 0.22);
      const rimR = new THREE.Mesh(rimGeo, darkInkMat);
      rimR.position.set(0.21, -0.02, 0.22);

      const lensL = new THREE.Mesh(lensGeo, amberLensMat);
      lensL.position.set(-0.21, -0.02, 0.22);
      const lensR = new THREE.Mesh(lensGeo, amberLensMat);
      lensR.position.set(0.21, -0.02, 0.22);

      const brow = new THREE.Mesh(bridgeGeo, brassMat);
      brow.position.set(0, 0.13, 0.22);

      const armL = new THREE.Mesh(armGeo, darkInkMat);
      armL.position.set(-0.37, 0.06, -0.05);
      const armR = new THREE.Mesh(armGeo, darkInkMat);
      armR.position.set(0.37, 0.06, -0.05);

      const tipL = new THREE.Mesh(armTipGeo, brassMat);
      tipL.position.set(-0.37, 0.01, -0.34);
      tipL.rotation.x = 0.45;
      const tipR = new THREE.Mesh(armTipGeo, brassMat);
      tipR.position.set(0.37, 0.01, -0.34);
      tipR.rotation.x = 0.45;

      g.add(rimL, rimR, lensL, lensR, brow, armL, armR, tipL, tipR);
      return normalizeUniformSize(g);
    };

    // ─── 3. Adventure Storm Lantern / Lamp (Stepped Brass Base + Globe + Flame + Bail) ───
    const lampBaseGeo = new THREE.CylinderGeometry(0.21, 0.25, 0.14, seg);
    const lampGlobeGeo = new THREE.CylinderGeometry(0.15, 0.17, 0.28, seg);
    const lampCoreGeo = new THREE.OctahedronGeometry(0.068, 1);
    const lampCapGeo = new THREE.CylinderGeometry(0.12, 0.22, 0.14, seg);
    const lampFinialGeo = new THREE.CylinderGeometry(0.05, 0.08, 0.08, seg);
    const lampStrutGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.36, 8);
    const lampBailGeo = new THREE.TorusGeometry(0.16, 0.016, 8, seg, Math.PI * 1.15);
    this.sharedGeos.push(
      lampBaseGeo,
      lampGlobeGeo,
      lampCoreGeo,
      lampCapGeo,
      lampFinialGeo,
      lampStrutGeo,
      lampBailGeo
    );

    const makeLantern = () => {
      const g = new THREE.Group();
      const base = new THREE.Mesh(lampBaseGeo, darkInkMat);
      base.position.y = -0.22;
      const baseBand = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.016, 8, seg), brassMat);
      baseBand.rotation.x = Math.PI / 2;
      baseBand.position.y = -0.15;

      const globe = new THREE.Mesh(lampGlobeGeo, warmGlassMat);
      globe.position.y = 0.0;
      const flame = new THREE.Mesh(lampCoreGeo, lanternFlameMat);
      flame.scale.set(0.8, 1.35, 0.8);

      const cap = new THREE.Mesh(lampCapGeo, darkInkMat);
      cap.position.y = 0.21;
      const finial = new THREE.Mesh(lampFinialGeo, brassMat);
      finial.position.y = 0.31;

      const bail = new THREE.Mesh(lampBailGeo, brassMat);
      bail.position.y = 0.28;
      bail.rotation.z = -0.12;

      [-1, 1].forEach((side) => {
        const strut = new THREE.Mesh(lampStrutGeo, brassMat);
        strut.position.set(side * 0.21, 0.02, 0);
        g.add(strut);
      });

      g.add(base, baseBand, globe, flame, cap, finial, bail);
      return normalizeUniformSize(g);
    };

    // ─── 4. Trail Helmet & Goggles (Matte Olive Shell + Visor Peak + Crimson Stripe + Goggles) ───
    const helmShellGeo = new THREE.SphereGeometry(0.32, seg, 16, 0, TAU, 0, Math.PI * 0.54);
    const helmRimGeo = new THREE.TorusGeometry(0.315, 0.024, 10, seg);
    helmRimGeo.rotateX(Math.PI / 2);
    const helmCrestGeo = new THREE.BoxGeometry(0.06, 0.05, 0.42);
    const helmBrimGeo = new THREE.CylinderGeometry(0.27, 0.34, 0.04, seg, 1, false, -0.8, 1.6);
    const gogglesFrameGeo = new THREE.ExtrudeGeometry(roundedRectShape(0.38, 0.14, 0.05), {
      depth: 0.06,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 2,
    });
    gogglesFrameGeo.center();
    const gogglesLensGeo = new THREE.BoxGeometry(0.32, 0.095, 0.04);
    const goggleStrapGeo = new THREE.TorusGeometry(0.326, 0.022, 8, seg);
    goggleStrapGeo.rotateX(Math.PI / 2);
    this.sharedGeos.push(
      helmShellGeo,
      helmRimGeo,
      helmCrestGeo,
      helmBrimGeo,
      gogglesFrameGeo,
      gogglesLensGeo,
      goggleStrapGeo
    );

    const makeHelmet = () => {
      const g = new THREE.Group();
      const shell = new THREE.Mesh(helmShellGeo, oliveMat);
      shell.scale.set(0.95, 0.92, 1.06);
      const rim = new THREE.Mesh(helmRimGeo, darkInkMat);
      rim.scale.set(0.95, 1.06, 1);
      rim.position.y = -0.02;

      const crest = new THREE.Mesh(helmCrestGeo, crimsonAccentMat);
      crest.position.set(0, 0.27, 0);

      const brim = new THREE.Mesh(helmBrimGeo, darkInkMat);
      brim.position.set(0, 0.01, 0.06);

      const strap = new THREE.Mesh(goggleStrapGeo, darkInkMat);
      strap.scale.set(0.96, 1.08, 1);
      strap.position.y = 0.06;

      const gFrame = new THREE.Mesh(gogglesFrameGeo, darkInkMat);
      gFrame.position.set(0, 0.06, 0.34);

      const gLens = new THREE.Mesh(gogglesLensGeo, amberLensMat);
      gLens.position.set(0, 0.06, 0.36);

      g.add(shell, rim, crest, brim, strap, gFrame, gLens);
      return normalizeUniformSize(g);
    };

    // ─── 5. Field Utility Knife (Walnut Handle Scales + Brass Bolsters + Drop-Point Steel Blade) ───
    const handleShape = roundedRectShape(0.46, 0.17, 0.065);
    const knifeHandleGeo = new THREE.ExtrudeGeometry(handleShape, {
      depth: 0.1,
      bevelEnabled: true,
      bevelThickness: 0.016,
      bevelSize: 0.016,
      bevelSegments: 2,
    });
    knifeHandleGeo.center();

    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0, -0.065);
    bladeShape.lineTo(0.38, -0.055);
    bladeShape.quadraticCurveTo(0.48, -0.01, 0.49, 0.058);
    bladeShape.lineTo(0.0, 0.072);
    bladeShape.closePath();
    const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.028,
      bevelEnabled: true,
      bevelThickness: 0.009,
      bevelSize: 0.007,
      bevelSegments: 2,
    });
    bladeGeo.translate(0, 0, -0.014);

    const bolsterGeo = new THREE.BoxGeometry(0.11, 0.18, 0.12);
    const rivetGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.14, 10);
    rivetGeo.rotateX(Math.PI / 2);
    const knifeRingGeo = new THREE.TorusGeometry(0.06, 0.018, 8, 16);
    this.sharedGeos.push(knifeHandleGeo, bladeGeo, bolsterGeo, rivetGeo, knifeRingGeo);

    const makeUtilityKnife = () => {
      const g = new THREE.Group();
      const handle = new THREE.Mesh(knifeHandleGeo, woodMat);
      handle.position.set(-0.18, -0.06, 0);
      handle.rotation.z = 0.24;

      const bolster = new THREE.Mesh(bolsterGeo, brassMat);
      bolster.position.set(0.02, -0.01, 0);
      bolster.rotation.z = 0.24;

      const blade = new THREE.Mesh(bladeGeo, steelMat);
      blade.position.set(0.04, 0.0, 0);
      blade.rotation.z = 0.24;

      [-0.28, -0.14].forEach((rx) => {
        const riv = new THREE.Mesh(rivetGeo, brassMat);
        riv.position.set(rx, rx * 0.24 - 0.02, 0);
        g.add(riv);
      });

      const lanyard = new THREE.Mesh(knifeRingGeo, brassMat);
      lanyard.position.set(-0.42, -0.12, 0);

      g.add(handle, bolster, blade, lanyard);
      return normalizeUniformSize(g);
    };

    NK_ITEMS.forEach((def, idx) => {
      let obj: THREE.Group;
      switch (def.kind) {
        case 'woodenMug':
          obj = makeWoodenMug();
          break;
        case 'sunglasses':
          obj = makeSunglasses();
          break;
        case 'lantern':
          obj = makeLantern();
          break;
        case 'helmet':
          obj = makeHelmet();
          break;
        case 'utilityKnife':
        default:
          obj = makeUtilityKnife();
          break;
      }

      const normFactor = obj.scale.x;
      obj.visible = false;
      this.scene.add(obj);
      this.items.push({
        ...def,
        obj,
        normFactor,
        spin: [(idx % 2 === 0 ? 1 : -1) * 0.14, (idx % 3 === 0 ? -1 : 1) * 0.26, 0.1],
        bob: 0.42 + idx * 0.08,
        ph: idx * 1.25,
        delay: 0.07 * idx,
        push: new THREE.Vector2(),
        pushV: new THREE.Vector2(),
        tiltX: 0,
        tiltY: 0,
      });
    });
  }

  update(t: number, dt: number, scrollY: number, ptr: PointerState, navHeight: number) {
    const safeDt = clamp(dt, 0.001, 0.05);
    const aspect = innerWidth / Math.max(1, innerHeight);
    const small = innerWidth < 760;
    const scrollNorm = clamp(scrollY / Math.max(600, innerHeight * 1.8));
    this.cam.updateMatrixWorld();

    const ptrAlpha = 1 - Math.exp(-10 * safeDt);
    const targetNormX = ptr.active ? clamp(ptr.x / Math.max(1, innerWidth), 0, 1) * 2 - 1 : 0;
    const targetNormY = ptr.active ? clamp(ptr.y / Math.max(1, innerHeight), 0, 1) * 2 - 1 : 0;
    this.smoothPtr.x += (targetNormX - this.smoothPtr.x) * ptrAlpha;
    this.smoothPtr.y += (targetNormY - this.smoothPtr.y) * ptrAlpha;

    for (const it of this.items) {
      const a = clamp((t - this.start - it.delay) / 1.4);
      const e = easeOut(a);
      it.obj.visible = a > 0.001 && !(small && !it.showOnMobile);
      if (!it.obj.visible) continue;

      const ang = it.angle + t * 0.16 + scrollNorm * 2.2;
      const rx = small ? 0.88 : 0.94;
      const ry = small ? 0.78 : 0.82;
      const z = it.z + Math.sin(ang * 0.8) * 0.65;
      const halfH = Math.tan((this.FOV * Math.PI) / 360) * (this.CAMZ - z);
      const halfW = halfH * aspect;
      const wpp = (2 * halfH) / Math.max(1, innerHeight);

      this.tmpV.copy(it.obj.position).project(this.cam);
      const sx = Number.isFinite(this.tmpV.x) ? ((this.tmpV.x + 1) / 2) * innerWidth : innerWidth / 2;
      const sy = Number.isFinite(this.tmpV.y) ? ((1 - this.tmpV.y) / 2) * innerHeight : innerHeight / 2;
      const dx = sx - ptr.x;
      const dy = sy - ptr.y;
      const dist = Math.hypot(dx, dy);

      const R = 190;
      let fx = 0;
      let fy = 0;
      if (ptr.active && dist < R && dist > 0.01) {
        const f = (1 - dist / R) * 2.4;
        fx = (dx / dist) * f;
        fy = (-dy / dist) * f;
      }

      const sh = this.shockAt;
      if (sh && !sh.done.has(it)) {
        sh.done.add(it);
        const qx = sx - sh.x;
        const qy = sy - sh.y;
        const qd = Math.hypot(qx, qy);
        if (Number.isFinite(qd) && qd > 1) {
          const fall = Math.max(0, 1 - qd / 1100);
          it.pushV.x += (qx / qd) * 2.2 * fall;
          it.pushV.y += (-qy / qd) * 2.2 * fall;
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

      const depthScale = (z + 4.0) / 4.0;
      const parX = this.smoothPtr.x * (small ? 0.14 : 0.68) * depthScale;
      const parY = this.smoothPtr.y * (small ? 0.12 : 0.48) * depthScale;
      const bob = Math.sin(t * it.bob + it.ph) * (small ? 0.06 : 0.11);

      let wx = Math.cos(ang) * rx * halfW + parX + it.push.x * wpp * 56;
      let wy = Math.sin(ang) * ry * halfH + bob - parY + it.push.y * wpp * 56;

      // Push revolving props toward the outer perimeter so reading columns & text stay clean
      const safeRx = halfW * (small ? 0.72 : 0.93);
      const safeRy = halfH * (small ? 0.82 : 0.84);
      const normX = wx / Math.max(0.1, safeRx);
      const normY = wy / Math.max(0.1, safeRy);
      const eDist = Math.hypot(normX, normY);
      if (eDist < 1.0 && eDist > 0.001) {
        const pushOut = 1.0 / eDist;
        wx = normX * pushOut * safeRx;
        wy = normY * pushOut * safeRy;
      }

      const maxEdgeX = Math.max(0.45, halfW - (small ? 0.36 : 0.46));
      const topLimitY = halfH - (navHeight + (small ? 36 : 44)) * wpp;
      const botLimitY = -halfH + (small ? 0.44 : 0.5);
      wx = clamp(wx, -maxEdgeX, maxEdgeX);
      wy = clamp(wy, botLimitY, topLimitY);

      it.obj.position.set(wx, wy, z);

      const targetTiltY = clamp(-dx / Math.max(260, innerWidth * 0.35), -1, 1) * 0.55 + this.smoothPtr.x * 0.38;
      const targetTiltX = clamp(-dy / Math.max(220, innerHeight * 0.35), -1, 1) * 0.45 + this.smoothPtr.y * 0.3;
      const tiltAlpha = 1 - Math.exp(-8 * safeDt);
      it.tiltX = Number.isFinite(it.tiltX) ? it.tiltX + (targetTiltX - it.tiltX) * tiltAlpha : 0;
      it.tiltY = Number.isFinite(it.tiltY) ? it.tiltY + (targetTiltY - it.tiltY) * tiltAlpha : 0;

      it.obj.rotation.set(
        it.rot[0] + Math.sin(t * 0.75 + it.ph) * 0.16 + it.tiltX,
        it.rot[1] + Math.sin(t * 0.58 + it.ph * 1.1) * 0.28 + it.tiltY,
        it.rot[2] + Math.cos(t * 0.5 + it.ph) * 0.14
      );

      // Uniform visual scale across all 5 Northern Kings props
      const scaleMul = NORTHERN_KINGS_UNIFORM_SCALE * (small ? 0.54 : 1) * (0.25 + 0.75 * e);
      it.obj.scale.setScalar(Math.max(0.001, it.normFactor * scaleMul));
    }
  }

  dispose() {
    this.sharedGeos.forEach((g) => g.dispose());
    this.sharedMaterials.forEach((m) => m.dispose());
    this.sharedTextures.forEach((tx) => tx.dispose());
    this.pmremTex?.dispose();
  }
}
