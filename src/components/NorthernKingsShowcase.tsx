import { useEffect, useRef, useState, type FC } from 'react';
import * as THREE from 'three';
import { animate } from 'motion';
import { ChevronLeft, ChevronRight, Compass, ExternalLink } from 'lucide-react';
import {
  NORTHERN_KINGS_COLLECTIONS,
  NORTHERN_KINGS_PILLARS,
  WORK_SOCIAL_CONFIG,
  type NorthernKingsCollection,
} from '../data/workDetailsData.ts';
import { NorthernKings3DScene } from '../webgl/northernKingsScene.ts';
import type { PointerState } from '../webgl/fireShader.ts';
import { ArrowIcon } from './BrandMark.tsx';

const EASE = [0.22, 1, 0.36, 1] as const;

const FLOATING_ACCENTS = [
  { id: 'nk-orn-mug', label: 'Oak Vessel Seal', top: '20%', left: '12px', depth: 14, kind: 'mug' as const },
  { id: 'nk-orn-compass', label: 'North Star Seal', top: '38%', right: '12px', depth: -18, kind: 'compass' as const },
  { id: 'nk-orn-lamp', label: 'Camp Lantern Seal', top: '64%', left: '12px', depth: 12, kind: 'lamp' as const },
  { id: 'nk-orn-crest', label: 'Northern Crest', top: '78%', right: '12px', depth: -14, kind: 'crest' as const },
] as const;

const AccentGlyph: FC<{ kind: (typeof FLOATING_ACCENTS)[number]['kind'] }> = ({ kind }) => {
  switch (kind) {
    case 'mug':
      return (
        <svg viewBox="0 0 48 48" className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d="M12 13h18v19a6 6 0 0 1-6 6h-6a6 6 0 0 1-6-6V13Z" />
          <path d="M30 17h4.5a4.5 4.5 0 0 1 0 9H30" />
          <path d="M12 20h18M12 30h18" strokeOpacity="0.6" />
        </svg>
      );
    case 'compass':
      return (
        <svg viewBox="0 0 48 48" className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <circle cx="24" cy="24" r="16" />
          <circle cx="24" cy="24" r="11" strokeDasharray="3 3" strokeOpacity="0.55" />
          <path d="M24 10l4 10 10 4-10 4-4 10-4-10-10-4 10-4Z" />
        </svg>
      );
    case 'lamp':
      return (
        <svg viewBox="0 0 48 48" className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d="M17 16a7 7 0 0 1 14 0" />
          <path d="M15 16h18l-2 17H17l-2-17Z" />
          <path d="M14 33h20l-2 6H16l-2-6Z" />
          <path d="M24 21c2 2.4 2.2 4.6 0 6.5-2.2-1.9-2-4.1 0-6.5Z" fill="currentColor" />
        </svg>
      );
    case 'crest':
    default:
      return (
        <svg viewBox="0 0 48 48" className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d="M10 14h28v13c0 8-7 13-14 15-7-2-14-7-14-15V14Z" />
          <path d="M17 24l5-6 4 4 5-6" />
        </svg>
      );
  }
};

export const NorthernKingsShowcase: FC = () => {
  const [activeCollectionId, setActiveCollectionId] = useState<NorthernKingsCollection['id']>('urban-code');
  const [activeFrameIdx, setActiveFrameIdx] = useState(0);
  const [activeProductId, setActiveProductId] = useState<string | null>(null);
  const [hoveredProductId, setHoveredProductId] = useState<string | null>(null);
  const [cardFrameMap, setCardFrameMap] = useState<Record<string, number>>({
    'urban-code': 0,
    'wild-frontier': 0,
  });
  const [webglActive, setWebglActive] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stagePanelRef = useRef<HTMLDivElement>(null);
  const stageImageRef = useRef<HTMLDivElement>(null);
  const accentRefs = useRef<Array<HTMLDivElement | null>>([]);

  const activeCollection =
    NORTHERN_KINGS_COLLECTIONS.find((c) => c.id === activeCollectionId) || NORTHERN_KINGS_COLLECTIONS[0];
  const safeFrameIdx = Math.min(activeFrameIdx, activeCollection.gallery.length - 1);
  const activeFrame = activeCollection.gallery[safeFrameIdx] || activeCollection.gallery[0];

  // Animate stage crossfade + gentle reveal whenever collection or image changes
  useEffect(() => {
    const rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (rm) return;
    if (stageImageRef.current) {
      animate(
        stageImageRef.current,
        { opacity: [0.45, 1], scale: [1.045, 1] },
        { duration: 0.52, ease: EASE }
      );
    }
  }, [activeCollectionId, safeFrameIdx]);

  useEffect(() => {
    const rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (rm || !stagePanelRef.current) return;
    animate(
      stagePanelRef.current,
      { opacity: [0.65, 1], y: [12, 0] },
      { duration: 0.45, ease: EASE }
    );
  }, [activeCollectionId]);

  // Mount dedicated 5-item Northern Kings 3D revolving prop layer + floating accents mouse parallax
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      renderer = null;
    }

    if (!renderer) {
      setWebglActive(false);
      return;
    }

    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rStr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
    const isSoftwareGl = /SwiftShader|llvmpipe|Software|Mesa/i.test(rStr);
    const DPR = isSoftwareGl ? 1 : Math.min(devicePixelRatio || 1, 2);

    renderer.setPixelRatio(DPR);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.setSize(innerWidth, innerHeight, false);

    const sceneEngine = new NorthernKings3DScene(renderer, isSoftwareGl);
    if (!isSoftwareGl) {
      renderer.compile(sceneEngine.scene, sceneEngine.cam);
    }

    const ptr: PointerState = {
      x: innerWidth / 2,
      y: innerHeight / 2,
      vx: 0,
      wind: 0,
      active: false,
    };

    const onPointerMove = (e: PointerEvent) => {
      ptr.vx = e.clientX - ptr.x;
      ptr.x = e.clientX;
      ptr.y = e.clientY;
      ptr.active = true;
    };
    const onPointerDown = (e: PointerEvent) => {
      ptr.x = e.clientX;
      ptr.y = e.clientY;
      ptr.active = true;
      sceneEngine.shockAt = { x: e.clientX, y: e.clientY, done: new Set() };
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglActive(false);
    };
    const onContextRestored = () => {
      setWebglActive(true);
    };

    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });

    let resizeTimer = 0;
    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        if (!renderer) return;
        sceneEngine.cam.aspect = innerWidth / Math.max(1, innerHeight);
        sceneEngine.cam.updateProjectionMatrix();
        renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(devicePixelRatio || 1, 2));
        renderer.setSize(innerWidth, innerHeight, false);
      }, 90);
    };
    window.addEventListener('resize', onResize, { passive: true });

    const navEl = document.querySelector('.nav') as HTMLElement | null;
    let navHeight = navEl?.offsetHeight || 72;
    let disposed = false;
    let rafId = 0;
    let swTimer = 0;
    let syncTimer = 0;
    let lastTime = performance.now() / 1000;
    let smoothNormX = 0;
    let smoothNormY = 0;

    const afterDraw = (ctx: WebGLRenderingContext | WebGL2RenderingContext, cb: () => void) => {
      if (!isSoftwareGl || !('fenceSync' in ctx)) {
        cb();
        return;
      }
      const gl2 = ctx as WebGL2RenderingContext;
      const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        cb();
        return;
      }
      gl2.flush();
      const poll = () => {
        if (disposed) {
          gl2.deleteSync(sync);
          return;
        }
        const status = gl2.clientWaitSync(sync, 0, 0);
        if (status === gl2.TIMEOUT_EXPIRED) {
          syncTimer = window.setTimeout(poll, 12);
        } else {
          gl2.deleteSync(sync);
          cb();
        }
      };
      poll();
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now() / 1000;
      const dt = Math.min(0.05, Math.max(0.001, now - lastTime));
      lastTime = now;

      navHeight = navEl?.offsetHeight || 72;
      const activeTime = rm ? 1.5 : now;
      sceneEngine.update(activeTime, dt, window.scrollY, ptr, navHeight);
      renderer?.clear();
      renderer?.render(sceneEngine.scene, sceneEngine.cam);

      // Smooth mouse-reactive float for perimeter emblem ornaments
      if (!rm) {
        const targetX = ptr.active ? (ptr.x / Math.max(1, innerWidth) - 0.5) * 2 : 0;
        const targetY = ptr.active ? (ptr.y / Math.max(1, innerHeight) - 0.5) * 2 : 0;
        const alpha = 1 - Math.exp(-7 * dt);
        smoothNormX += (targetX - smoothNormX) * alpha;
        smoothNormY += (targetY - smoothNormY) * alpha;

        accentRefs.current.forEach((el, idx) => {
          if (!el) return;
          const depth = FLOATING_ACCENTS[idx]?.depth || 16;
          const driftX = Math.cos(now * 0.48 + idx * 1.4) * 6 + smoothNormX * depth;
          const driftY = Math.sin(now * 0.62 + idx * 1.1) * 9 + smoothNormY * depth;
          const rot = Math.sin(now * 0.42 + idx) * 7 + smoothNormX * 6;
          el.style.transform = `translate3d(${driftX.toFixed(2)}px, ${driftY.toFixed(2)}px, 0) rotate(${rot.toFixed(2)}deg)`;
        });
      }

      if (rm) return;
      if (isSoftwareGl) {
        afterDraw(gl, () => {
          if (!disposed) swTimer = window.setTimeout(tick, 75);
        });
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    if (rm) {
      tick();
    } else {
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(swTimer);
      clearTimeout(syncTimer);
      clearTimeout(resizeTimer);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('resize', onResize);
      sceneEngine.dispose();
      renderer?.dispose();
    };
  }, []);

  const handleSelectCollection = (id: NorthernKingsCollection['id']) => {
    setActiveCollectionId(id);
    setActiveFrameIdx(0);
    setActiveProductId(null);
    setHoveredProductId(null);
  };

  const stepGallery = (delta: number) => {
    const len = activeCollection.gallery.length;
    setActiveProductId(null);
    setActiveFrameIdx((prev) => (prev + delta + len) % len);
  };

  const stepCardPreview = (collectionId: string, total: number, delta: number) => {
    setCardFrameMap((prev) => ({
      ...prev,
      [collectionId]: ((prev[collectionId] ?? 0) + delta + total) % total,
    }));
  };

  return (
    <div className="relative space-y-20" data-testid="northern-kings-showcase">
      {/* 3D Revolving Product Canvas Overlay (5 uniform-size Northern Kings objects following mouse) */}
      {webglActive && (
        <canvas
          ref={canvasRef}
          className="nk-3d-canvas"
          data-testid="nk-3d-canvas"
          aria-hidden="true"
        />
      )}

      {/* Subtle Floating Emblem Accents tracking cursor gently along viewport edges */}
      <div className="nk-float-ornaments" aria-hidden="true">
        {FLOATING_ACCENTS.map((orn, idx) => (
          <div
            key={orn.id}
            ref={(node) => {
              accentRefs.current[idx] = node;
            }}
            className="nk-float-ornament"
            style={{
              top: orn.top,
              left: 'left' in orn ? orn.left : undefined,
              right: 'right' in orn ? orn.right : undefined,
            }}
          >
            <AccentGlyph kind={orn.kind} />
          </div>
        ))}
      </div>

      {/* 1. Brand Story + Five Curated Pillars */}
      <section className="relative z-10">
        <div
          className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8 pb-5 border-b"
          style={{ borderColor: 'var(--line)' }}
        >
          <div>
            <div className="eyebrow label">Brand Direction · northernkings.in</div>
            <h2 className="h2" style={{ fontSize: 'clamp(32px, 4.4vw, 60px)' }}>
              Two Worlds, <em>One Standard</em>
            </h2>
          </div>
          <p className="text-base leading-relaxed max-w-md m-0" style={{ color: 'var(--ink)', opacity: 0.84 }}>
            Shaped for daily urban identity on one side and expedition durability on the other.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-5 text-base sm:text-lg leading-relaxed" style={{ color: 'var(--ink)' }}>
            <p className="font-semibold text-xl sm:text-2xl leading-snug" style={{ color: 'var(--deep)' }}>
              Northern Kings brings tactile craft and functional gear into two sharp, unmistakable collections.
            </p>
            <p>
              Available at{' '}
              <a
                href={WORK_SOCIAL_CONFIG.northernKingsStoreUrl}
                target="_blank"
                rel="noreferrer"
                className="underline font-semibold"
                style={{ color: 'var(--red)' }}
              >
                northernkings.in
              </a>
              , the house moves intentionally between{' '}
              <strong style={{ color: 'var(--deep)' }}>01. The Urban Code</strong> (leather jackets, turned wooden drinkware, winter layers, and everyday accessories) and{' '}
              <strong style={{ color: 'var(--deep)' }}>02. The Wild Frontier</strong> (shelters, helmets, storm lanterns, blades, and backcountry kits).
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-3 font-mono text-xs uppercase tracking-wider" style={{ color: 'var(--deep)' }}>
              <span className="inline-flex items-center gap-2">
                <Compass className="w-4 h-4" style={{ color: 'var(--red)' }} aria-hidden="true" />
                Move your cursor across the screen to interact with the 5 revolving 3D Northern Kings pieces
              </span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="card-paper" style={{ borderColor: 'var(--deep)' }}>
              <div className="label mb-4" style={{ color: 'var(--red)' }}>
                CATALOGUE PILLARS · NORTHERN KINGS
              </div>
              <ul className="space-y-3 text-base" style={{ color: 'var(--deep)' }}>
                {NORTHERN_KINGS_PILLARS.map((pillar, idx) => (
                  <li
                    key={pillar}
                    className="flex items-center gap-3 pb-3 last:pb-0 border-b last:border-b-0"
                    style={{ borderColor: 'var(--line)' }}
                  >
                    <span className="font-mono text-xs font-medium" style={{ color: 'var(--red)' }}>
                      0{idx + 1}
                    </span>
                    <span className="font-semibold">{pillar}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Bespoke Interactive Two-Collection Editorial Showcase */}
      <section className="relative z-10" aria-labelledby="nk-collections-heading">
        <div
          className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8 pb-5 border-b"
          style={{ borderColor: 'var(--line)' }}
        >
          <div>
            <div className="eyebrow label">Flagship Collections · Interactive Lookbook</div>
            <h2 id="nk-collections-heading" className="h2" style={{ fontSize: 'clamp(34px, 4.8vw, 64px)' }}>
              The <em>Collections</em>
            </h2>
          </div>

          {/* Interactive Chapter Switcher */}
          <div className="nk-tab-bar" role="tablist" aria-label="Northern Kings Collections">
            {NORTHERN_KINGS_COLLECTIONS.map((col) => {
              const selected = col.id === activeCollectionId;
              return (
                <button
                  key={col.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  className={`nk-tab ${selected ? 'is-active' : ''}`}
                  onClick={() => handleSelectCollection(col.id)}
                >
                  <span className="font-mono text-xs opacity-75">{col.num}.</span>
                  <span>{col.title}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Flagship Stage */}
        <div ref={stagePanelRef} className="nk-stage card-paper" style={{ borderColor: 'var(--deep)' }}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* Left 7 Cols: Animated Lookbook Photo Viewer & Thumbnail Strip */}
            <div className="lg:col-span-7 space-y-4">
              <div className="nk-stage__viewport">
                <div ref={stageImageRef} className="nk-stage__img-wrap">
                  <img
                    src={activeFrame.src}
                    alt={activeFrame.alt}
                    decoding="async"
                    className="nk-stage__img"
                  />
                </div>

                {/* Top Left Chapter Overlay + Bottom Controls */}
                <div className="nk-stage__chrome-top">
                  <span className="nk-stage__tag">{activeFrame.tag}</span>
                  <span className="nk-stage__counter">
                    0{safeFrameIdx + 1} / 0{activeCollection.gallery.length}
                  </span>
                </div>

                <div className="nk-stage__chrome-bottom">
                  <p className="nk-stage__caption">{activeFrame.caption}</p>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      className="nk-stage__arrow"
                      aria-label={`Previous ${activeCollection.title} photograph`}
                      onClick={() => stepGallery(-1)}
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      className="nk-stage__arrow"
                      aria-label={`Next ${activeCollection.title} photograph`}
                      onClick={() => stepGallery(1)}
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Animated Thumbnail Filmstrip */}
              <div className="nk-thumbs" role="group" aria-label={`${activeCollection.title} gallery frames`}>
                {activeCollection.gallery.map((frame, idx) => {
                  const isActive = idx === safeFrameIdx;
                  return (
                    <button
                      key={frame.id}
                      type="button"
                      aria-label={`View look ${idx + 1}: ${frame.caption}`}
                      aria-pressed={isActive}
                      onClick={() => setActiveFrameIdx(idx)}
                      className={`nk-thumb ${isActive ? 'is-active' : ''}`}
                    >
                      <img src={frame.src} alt={frame.alt} decoding="async" />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right 5 Cols: Editorial Copy + Interactive Products Index */}
            <div className="lg:col-span-5 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3 pb-3 border-b" style={{ borderColor: 'var(--line)' }}>
                  <span className="label" style={{ color: 'var(--red)' }}>
                    {activeCollection.num}. {activeCollection.subtitle}
                  </span>
                  <span className="font-mono text-xs" style={{ color: 'var(--deep)', opacity: 0.72 }}>
                    {activeCollection.products.length} ESSENTIALS
                  </span>
                </div>

                <h3
                  className="font-extrabold tracking-tight leading-none"
                  style={{ color: 'var(--deep)', fontSize: 'clamp(30px, 3.2vw, 46px)' }}
                >
                  {activeCollection.title}
                </h3>

                <p className="text-base leading-relaxed" style={{ color: 'var(--ink)' }}>
                  {activeCollection.description}
                </p>

                <p className="font-mono text-xs uppercase tracking-wider pt-1" style={{ color: 'var(--deep)', opacity: 0.78 }}>
                  {activeCollection.craftNote}
                </p>
              </div>

              {/* Interactive Product Index (hover or click highlights matching image) */}
              <div className="space-y-2 pt-2 border-t" style={{ borderColor: 'var(--line)' }}>
                <div className="label pb-1" style={{ color: 'var(--red)' }}>
                  PRODUCTS IN THIS CHAPTER
                </div>
                <div className="divide-y" style={{ borderColor: 'var(--line)' }}>
                  {activeCollection.products.map((prod) => {
                    const fallbackMatchId = activeCollection.products.find((p) => p.galleryIndex === safeFrameIdx)?.id;
                    const focusedId = hoveredProductId ?? activeProductId ?? fallbackMatchId;
                    const isFocused = focusedId === prod.id;
                    return (
                      <button
                        key={prod.id}
                        type="button"
                        onMouseEnter={() => {
                          setHoveredProductId(prod.id);
                          setActiveProductId(prod.id);
                          setActiveFrameIdx(prod.galleryIndex);
                        }}
                        onMouseLeave={() => setHoveredProductId(null)}
                        onClick={() => {
                          setActiveProductId(prod.id);
                          setActiveFrameIdx(prod.galleryIndex);
                        }}
                        className={`nk-product-row ${isFocused ? 'is-focused' : ''}`}
                      >
                        <div className="flex items-baseline justify-between gap-3 w-full text-left">
                          <span className="inline-flex items-baseline gap-3">
                            <span className="font-mono text-xs font-medium" style={{ color: 'var(--red)' }}>
                              {prod.num}
                            </span>
                            <span className="font-bold text-base sm:text-lg" style={{ color: 'var(--deep)' }}>
                              {prod.name}
                            </span>
                          </span>
                          <span className="font-mono text-[11px] uppercase tracking-wider" style={{ color: 'var(--red)' }}>
                            Preview →
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-left mt-1 mb-0" style={{ color: 'var(--ink)', opacity: 0.82 }}>
                          {prod.note}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-3 border-t flex flex-wrap items-center justify-between gap-3" style={{ borderColor: 'var(--line)' }}>
                <a
                  href={WORK_SOCIAL_CONFIG.northernKingsStoreUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn w-full justify-between"
                >
                  <span>Shop {activeCollection.title}</span>
                  <ArrowIcon />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Side-by-Side Dual-World Editorial Overview (Both 2 Collections at a Glance) */}
      <section className="relative z-10" aria-labelledby="nk-dual-world-heading">
        <div
          className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8 pb-5 border-b"
          style={{ borderColor: 'var(--line)' }}
        >
          <div>
            <div className="eyebrow label">Complete Catalogue · Dual Chapters</div>
            <h2 id="nk-dual-world-heading" className="h2" style={{ fontSize: 'clamp(30px, 4.1vw, 56px)' }}>
              Urban Code <em>vs</em> Wild Frontier
            </h2>
          </div>
          <p className="text-base leading-relaxed max-w-md m-0" style={{ color: 'var(--ink)', opacity: 0.84 }}>
            Compare both Northern Kings chapters side by side — switch photos inline or inspect every product line.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {NORTHERN_KINGS_COLLECTIONS.map((col) => {
            const curCardIdx = (cardFrameMap[col.id] ?? 0) % col.gallery.length;
            const curFrame = col.gallery[curCardIdx] || col.gallery[0];
            const isSelectedChapter = col.id === activeCollectionId;

            return (
              <article
                key={col.id}
                className={`nk-dual-card card-paper flex flex-col justify-between gap-6 ${isSelectedChapter ? 'is-selected' : ''}`}
              >
                <div className="space-y-5">
                  <div className="nk-dual-card__media">
                    <img
                      key={curFrame.id}
                      src={curFrame.src}
                      alt={curFrame.alt}
                      decoding="async"
                      className="nk-dual-card__img"
                    />
                    <div className="nk-dual-card__overlay">
                      <span className="font-mono text-[11px] uppercase tracking-widest">
                        {col.num} · {col.subtitle}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          className="nk-stage__arrow nk-stage__arrow--sm"
                          aria-label={`Previous image for ${col.title}`}
                          onClick={() => stepCardPreview(col.id, col.gallery.length, -1)}
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          className="nk-stage__arrow nk-stage__arrow--sm"
                          aria-label={`Next image for ${col.title}`}
                          onClick={() => stepCardPreview(col.id, col.gallery.length, 1)}
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Quick dot indicators */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      {col.gallery.map((g, i) => (
                        <button
                          key={g.id}
                          type="button"
                          aria-label={`Show photo ${i + 1} in ${col.title}`}
                          onClick={() =>
                            setCardFrameMap((prev) => ({
                              ...prev,
                              [col.id]: i,
                            }))
                          }
                          className={`nk-dot ${i === curCardIdx ? 'is-active' : ''}`}
                        />
                      ))}
                    </div>
                    <span className="font-mono text-[11px] uppercase tracking-wider" style={{ color: 'var(--red)' }}>
                      {curFrame.tag}
                    </span>
                  </div>

                  <div>
                    <div className="label mb-1" style={{ color: 'var(--red)' }}>
                      {col.num}. {col.subtitle}
                    </div>
                    <h3 className="font-extrabold text-3xl tracking-tight" style={{ color: 'var(--deep)' }}>
                      {col.title}
                    </h3>
                    <p className="text-sm sm:text-base leading-relaxed mt-3" style={{ color: 'var(--ink)', opacity: 0.9 }}>
                      {col.description}
                    </p>
                  </div>

                  <div className="pt-4 border-t" style={{ borderColor: 'var(--line)' }}>
                    <div className="font-mono text-[11px] uppercase tracking-widest mb-3" style={{ color: 'var(--deep)', opacity: 0.72 }}>
                      Products
                    </div>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2.5 text-sm font-semibold" style={{ color: 'var(--deep)' }}>
                      {col.products.map((prod) => (
                        <li key={prod.id} className="flex items-baseline gap-2">
                          <span className="font-mono text-[11px]" style={{ color: 'var(--red)' }}>
                            {prod.num}
                          </span>
                          <span>{prod.name}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="pt-4 border-t flex flex-wrap items-center justify-between gap-3" style={{ borderColor: 'var(--line)' }}>
                  <button
                    type="button"
                    className="btn btn--ghost"
                    onClick={() => {
                      handleSelectCollection(col.id);
                      stagePanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }}
                  >
                    Open Lookbook
                  </button>
                  <a
                    href={WORK_SOCIAL_CONFIG.northernKingsStoreUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono text-xs font-medium uppercase tracking-wider inline-flex items-center gap-1.5 hover:underline"
                    style={{ color: 'var(--red)' }}
                  >
                    northernkings.in <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 4. Official Storefront Closing Band */}
      <section
        className="relative z-10 card-paper"
        style={{ background: 'var(--char)', color: 'var(--cream)', borderColor: 'var(--deep)' }}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-3">
            <div className="label" style={{ color: '#FF8A72' }}>
              OFFICIAL STOREFRONT · HTTPS://NORTHERNKINGS.IN
            </div>
            <h2 className="font-extrabold text-3xl sm:text-4xl tracking-tight" style={{ color: 'var(--cream)' }}>
              Carry your own code in the city, or push past the treeline.
            </h2>
            <p className="text-base leading-relaxed" style={{ color: 'rgba(243, 234, 219, 0.86)' }}>
              Visit Northern Kings directly to shop handcrafted wooden drinkware, leather outerwear, everyday accessories, and outdoor expedition gear.
            </p>
          </div>
          <div className="lg:col-span-5 flex flex-wrap lg:justify-end gap-3">
            <a
              href={WORK_SOCIAL_CONFIG.northernKingsStoreUrl}
              target="_blank"
              rel="noreferrer"
              className="btn"
            >
              Explore Store <ArrowIcon />
            </a>
            <a
              href={WORK_SOCIAL_CONFIG.northernKingsStoreUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn--cream"
            >
              Discover Products <ArrowIcon />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};
