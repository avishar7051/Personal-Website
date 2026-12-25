import {
  useEffect,
  useRef,
  useState,
  type FC,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { animate } from 'motion';
import type { WorkDetailBase } from '../data/workDetailsData.ts';
import { computeHeroGalleryIndex } from '../utils/folioLogic.ts';
import { WORK_SVGS } from '../utils/storyArt.ts';
import { emblemBg } from './BrandMark.tsx';

export interface HeroMediaFrame {
  src: string;
  alt: string;
  label?: string;
}

export interface HeroShowcaseMediaProps {
  frames: HeroMediaFrame[];
  fallbackArtKey: WorkDetailBase['artKey'];
  objectPosition?: string;
  contain?: boolean;
  aspectRatio?: string;
  background?: string;
  dataTestId?: string;
}

const CROSSFADE_MS = 860;
const AUTO_INTERVAL_MS = 3500;
const SCROLL_STEP_PX = 140;
const EASE = [0.22, 1, 0.36, 1] as const;

function easeOutQuint(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 5);
}

export const HeroShowcaseMedia: FC<HeroShowcaseMediaProps> = ({
  frames,
  fallbackArtKey,
  objectPosition = 'center center',
  contain = false,
  aspectRatio = '4 / 3',
  background,
  dataTestId = 'work-hero-media',
}) => {
  const safeFrames: HeroMediaFrame[] =
    frames.length > 0
      ? frames
      : [{ src: '', alt: 'Editorial archive preview', label: 'Archive' }];

  const isMulti = safeFrames.length > 1;
  const [autoStep, setAutoStep] = useState(0);
  const [scrollY, setScrollY] = useState(0);
  const [manualOffset, setManualOffset] = useState<number | null>(null);
  const [failedSrcs, setFailedSrcs] = useState<Record<string, boolean>>({});
  const [prevFrame, setPrevFrame] = useState<HeroMediaFrame | null>(null);
  const [transitionMode, setTransitionMode] = useState<'init' | 'auto' | 'scroll' | 'manual'>('init');

  const frameRef = useRef<HTMLDivElement | null>(null);
  const activeImgRef = useRef<HTMLImageElement | null>(null);
  const ghostRef = useRef<HTMLDivElement | null>(null);
  const sheenRef = useRef<HTMLDivElement | null>(null);

  const pausedRef = useRef(false);
  const reducedMotionRef = useRef(false);
  const lastScrollYRef = useRef(0);
  const lastIndexRef = useRef(0);
  const enterAnimRef = useRef<{ start: number; dir: number; active: boolean }>({
    start: 0,
    dir: 1,
    active: false,
  });

  const pointerRef = useRef({
    tx: 0,
    ty: 0,
    cx: 0,
    cy: 0,
    hovering: false,
  });
  const scrollOffsetRef = useRef({ target: 0, current: 0 });
  const rafRef = useRef<number | null>(null);
  const lastTickRef = useRef(0);

  const computedAutoIdx = computeHeroGalleryIndex(
    autoStep,
    scrollY,
    safeFrames.length,
    SCROLL_STEP_PX
  );
  const activeIdx =
    manualOffset !== null
      ? ((manualOffset % safeFrames.length) + safeFrames.length) % safeFrames.length
      : computedAutoIdx;
  const currentFrame = safeFrames[activeIdx] ?? safeFrames[0];

  // Reset per-chapter state cleanly when frames list identity/length changes
  const gallerySignature = safeFrames.map((f) => f.src).join('|');
  useEffect(() => {
    setAutoStep(0);
    setManualOffset(null);
    setPrevFrame(null);
    setTransitionMode('init');
    lastIndexRef.current = 0;
  }, [gallerySignature]);

  // Preload & decode all frames smoothly on mount so transitions never flash
  useEffect(() => {
    if (!isMulti || typeof Image === 'undefined') return;
    const preloaded: HTMLImageElement[] = [];
    for (const f of safeFrames) {
      if (!f.src) continue;
      const img = new Image();
      img.src = f.src;
      img.decode?.().catch(() => {});
      preloaded.push(img);
    }
    return () => {
      preloaded.length = 0;
    };
  }, [isMulti, gallerySignature]);

  // Detect reduced motion preference
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotionRef.current = mq.matches;
    const onChange = () => {
      reducedMotionRef.current = mq.matches;
    };
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  // Unified 60fps damped physics + slide-reveal loop (runs only while animating or pointer active)
  const ensureLoop = () => {
    if (rafRef.current !== null || typeof window === 'undefined') return;
    lastTickRef.current = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTickRef.current) / 1000));
      lastTickRef.current = now;

      const ptr = pointerRef.current;
      const damp = 1 - Math.exp(-10 * dt);
      ptr.cx += (ptr.tx - ptr.cx) * damp;
      ptr.cy += (ptr.ty - ptr.cy) * damp;

      const scr = scrollOffsetRef.current;
      scr.current += (scr.target - scr.current) * damp;

      let enterY = 0;
      let enterScale = contain ? 1.0 : 1.04;
      if (enterAnimRef.current.active && !reducedMotionRef.current) {
        const elapsed = now - enterAnimRef.current.start;
        const p = Math.min(1, elapsed / CROSSFADE_MS);
        const eased = easeOutQuint(p);
        const inv = 1 - eased;
        enterY = enterAnimRef.current.dir * 20 * inv;
        enterScale = (contain ? 1.03 : 1.085) - (contain ? 0.03 : 0.045) * eased;
        if (p >= 1) {
          enterAnimRef.current.active = false;
        }
      }

      if (frameRef.current) {
        if (reducedMotionRef.current) {
          frameRef.current.style.transform = '';
        } else {
          const rx = (-ptr.cy * 5.2).toFixed(3);
          const ry = (ptr.cx * 6.4).toFixed(3);
          const hoverBoost = ptr.hovering ? 1.012 : 1.0;
          frameRef.current.style.transform = `perspective(1050px) rotateX(${rx}deg) rotateY(${ry}deg) scale3d(${hoverBoost}, ${hoverBoost}, 1)`;
        }
      }

      if (activeImgRef.current) {
        if (reducedMotionRef.current) {
          activeImgRef.current.style.transform = '';
        } else {
          const panX = (-ptr.cx * (contain ? 6 : 11)).toFixed(2);
          const panY = (-ptr.cy * (contain ? 6 : 9) + enterY + scr.current).toFixed(2);
          activeImgRef.current.style.transform = `translate3d(${panX}px, ${panY}px, 0) scale(${enterScale.toFixed(4)})`;
        }
      }

      if (sheenRef.current) {
        const sx = (50 + ptr.cx * 36).toFixed(1);
        const sy = (44 + ptr.cy * 32).toFixed(1);
        const alpha = ptr.hovering ? 0.24 : 0.08 + Math.min(0.1, Math.abs(ptr.cx) * 0.1);
        sheenRef.current.style.opacity = alpha.toFixed(2);
        sheenRef.current.style.background = `radial-gradient(circle at ${sx}% ${sy}%, rgba(255, 249, 239, 0.55) 0%, rgba(255, 249, 239, 0.12) 34%, transparent 66%)`;
      }

      const settledPtr =
        !ptr.hovering &&
        Math.abs(ptr.cx - ptr.tx) < 0.002 &&
        Math.abs(ptr.cy - ptr.ty) < 0.002;
      const settledScroll = Math.abs(scr.current - scr.target) < 0.04;
      const settledEnter = !enterAnimRef.current.active;

      if (settledPtr && settledScroll && settledEnter) {
        rafRef.current = null;
        return;
      }

      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
  };

  // Cleanup animation loop on unmount
  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  // Auto-advance timer (pauses cleanly on hover or reduced motion)
  useEffect(() => {
    if (!isMulti) return;
    const id = window.setInterval(() => {
      if (pausedRef.current || reducedMotionRef.current) return;
      setManualOffset(null);
      setTransitionMode('auto');
      setAutoStep((s) => (s + 1) % safeFrames.length);
    }, AUTO_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [isMulti, safeFrames.length]);

  // Passive scroll listener triggers smooth scroll-switch index + gentle parallax
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onScroll = () => {
      const y = window.scrollY || 0;
      const delta = y - lastScrollYRef.current;
      lastScrollYRef.current = y;

      scrollOffsetRef.current.target = contain ? 0 : Math.min(10, Math.max(-10, y * 0.025));
      ensureLoop();

      if (!isMulti) return;
      if (Math.abs(delta) > 4) {
        setManualOffset(null);
        setTransitionMode('scroll');
      }
      setScrollY(y);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [isMulti, contain]);

  // Ambient subtle pointer follow across the top hero viewport for intuitive mouse responsiveness
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onWindowPointerMove = (e: PointerEvent) => {
      const el = frameRef.current;
      if (!el || reducedMotionRef.current) return;
      const rect = el.getBoundingClientRect();
      // Skip if user already scrolled well past hero
      if (rect.bottom < -40 || rect.top > window.innerHeight + 40) return;

      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const normX = Math.max(-1, Math.min(1, (e.clientX - cx) / Math.max(240, rect.width * 0.9)));
      const normY = Math.max(-1, Math.min(1, (e.clientY - cy) / Math.max(200, rect.height * 0.9)));

      const insideCard =
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom;

      pointerRef.current.hovering = insideCard;
      pointerRef.current.tx = insideCard ? normX : normX * 0.45;
      pointerRef.current.ty = insideCard ? normY : normY * 0.45;
      ensureLoop();
    };

    window.addEventListener('pointermove', onWindowPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onWindowPointerMove);
  }, []);

  // Trigger dual-layer smooth crossfade whenever activeIdx updates
  useEffect(() => {
    const prevIdx = lastIndexRef.current;
    if (prevIdx === activeIdx) return;

    const departing = safeFrames[prevIdx] ?? null;
    lastIndexRef.current = activeIdx;
    if (departing) {
      setPrevFrame(departing);
    }

    const forward =
      activeIdx > prevIdx || (prevIdx === safeFrames.length - 1 && activeIdx === 0);
    const dir = transitionMode === 'scroll' ? (lastScrollYRef.current >= 0 && forward ? 1 : -1) : 1;

    if (!reducedMotionRef.current) {
      enterAnimRef.current = {
        start: performance.now(),
        dir,
        active: true,
      };
      ensureLoop();

      if (activeImgRef.current) {
        animate(
          activeImgRef.current,
          { opacity: [0.08, 1] },
          { duration: CROSSFADE_MS / 1000, ease: EASE }
        );
      }
      if (ghostRef.current) {
        animate(
          ghostRef.current,
          { opacity: [1, 0], scale: [1, 0.97] },
          { duration: (CROSSFADE_MS + 60) / 1000, ease: EASE }
        );
      }
    }

    const cleanupTimer = window.setTimeout(() => {
      setPrevFrame(null);
    }, CROSSFADE_MS + 120);

    return () => window.clearTimeout(cleanupTimer);
  }, [activeIdx, safeFrames, transitionMode]);

  const handleCardPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    pointerRef.current.hovering = true;
    pointerRef.current.tx = Math.max(-1, Math.min(1, nx));
    pointerRef.current.ty = Math.max(-1, Math.min(1, ny));
    ensureLoop();
  };

  const handleCardPointerLeave = () => {
    pausedRef.current = false;
    pointerRef.current.hovering = false;
    pointerRef.current.tx = 0;
    pointerRef.current.ty = 0;
    ensureLoop();
  };

  const currentFailed = !currentFrame.src || Boolean(failedSrcs[currentFrame.src]);

  return (
    <div
      ref={frameRef}
      className="journal__thumb nk-hero-media w-full"
      data-testid={dataTestId}
      data-active-index={activeIdx}
      data-active-src={currentFrame.src}
      data-transition-mode={transitionMode}
      style={{
        aspectRatio,
        background: background || emblemBg(fallbackArtKey),
      }}
      onPointerEnter={() => {
        pausedRef.current = true;
      }}
      onPointerMove={handleCardPointerMove}
      onPointerLeave={handleCardPointerLeave}
    >
      {/* Active primary image kept as direct first <img> child (img:nth-of-type(1)) */}
      {!currentFailed ? (
        <img
          ref={activeImgRef}
          src={currentFrame.src}
          alt={currentFrame.alt}
          referrerPolicy="no-referrer"
          decoding="async"
          onError={() =>
            setFailedSrcs((prev) =>
              currentFrame.src ? { ...prev, [currentFrame.src]: true } : prev
            )
          }
          className={`nk-hero-media__img w-full h-full ${
            contain ? 'img--contain object-contain' : 'object-cover'
          }`}
          style={{ objectPosition }}
        />
      ) : (
        <div
          className="w-full h-full flex items-center justify-center relative z-[2]"
          style={{ background: emblemBg(fallbackArtKey) }}
          dangerouslySetInnerHTML={{ __html: WORK_SVGS[fallbackArtKey]() }}
        />
      )}

      {/* Outgoing crossfade ghost sits behind foreground <img> */}
      {prevFrame && prevFrame.src && !failedSrcs[prevFrame.src] && (
        <div ref={ghostRef} className="nk-hero-media__ghost" aria-hidden="true">
          <img
            src={prevFrame.src}
            alt=""
            className={`w-full h-full ${contain ? 'img--contain object-contain' : 'object-cover'}`}
            style={{ objectPosition }}
          />
        </div>
      )}

      {/* Cursor-tracked warm studio sheen */}
      <div ref={sheenRef} className="nk-hero-media__sheen" aria-hidden="true" />

      {/* Minimal editorial HUD & frame indicators for multi-frame hero gallery */}
      {isMulti && (
        <div className="nk-hero-media__hud">
          <div className="nk-hero-media__meta">
            <span className="nk-hero-media__label">{currentFrame.label || 'Editorial Preview'}</span>
            <span className="nk-hero-media__count">
              {String(activeIdx + 1).padStart(2, '0')} / {String(safeFrames.length).padStart(2, '0')}
            </span>
          </div>
          <div className="nk-hero-media__dots" role="tablist" aria-label="Hero showcase frames">
            {safeFrames.map((frame, i) => (
              <button
                key={`${frame.src}-${i}`}
                type="button"
                role="tab"
                aria-selected={i === activeIdx}
                aria-label={`Show hero frame ${i + 1}: ${frame.label || frame.alt}`}
                onClick={() => {
                  setTransitionMode('manual');
                  setManualOffset(i);
                }}
                className={`nk-hero-media__dot${i === activeIdx ? ' is-active' : ''}`}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
