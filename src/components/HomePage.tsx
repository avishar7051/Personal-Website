import { useEffect, useRef, type FC } from 'react';
import * as THREE from 'three';
import { animate, inView, scroll, stagger } from 'motion';
import {
  JOURNAL_STORIES,
  PROFILE,
  QUOTES,
  TICKER_ITEMS,
  WORK_PIECES,
  type PageRoute,
  type StoryArtKey,
  type WorkArtKey,
} from '../data/portfolioData.ts';
import { FALLBACK_SVG, photoURL, workArtHTML } from '../utils/storyArt.ts';
import { FireText, type PointerState } from '../webgl/fireShader.ts';
import { AmbientScene } from '../webgl/ambientScene.ts';
import { mountClothReceipt, mountWindReviews } from '../webgl/clothAndWind.ts';
import { ArrowIcon, emblemBg, SparkMeter, WorkEmblem } from './BrandMark.tsx';

interface HomePageProps {
  onNavigate: (route: PageRoute, hash?: string) => void;
  onSelectPiece: (pieceId: string, targetRoute?: PageRoute) => void;
  skipIntro: boolean;
  onIntroComplete: () => void;
}

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const map = (v: number, a: number, b: number) => clamp((v - a) / (b - a));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const EASE = [0.22, 1, 0.36, 1] as const;

const splitWordsInContainer = (el: Element, cls: 'wi' | 'w' = 'wi') => {
  const walk = (node: Node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        (n.textContent || '').split(/(\s+)/).forEach((tok) => {
          if (!tok) return;
          if (/^\s+$/.test(tok)) {
            frag.appendChild(document.createTextNode(' '));
            return;
          }
          if (cls === 'w') {
            const s = document.createElement('span');
            s.className = 'w';
            s.textContent = tok;
            frag.appendChild(s);
            return;
          }
          const m = document.createElement('span');
          m.className = 'wm';
          const i = document.createElement('span');
          i.className = 'wi';
          i.textContent = tok;
          m.appendChild(i);
          frag.appendChild(m);
        });
        n.parentNode?.replaceChild(frag, n);
      } else if (
        n.nodeType === 1 &&
        !(n as Element).classList.contains('wm') &&
        !(n as Element).classList.contains('w')
      ) {
        walk(n);
      }
    });
  };
  walk(el);
};

export const HomePage: FC<HomePageProps> = ({
  onNavigate,
  onSelectPiece,
  skipIntro,
  onIntroComplete,
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const glCanvasRef = useRef<HTMLCanvasElement>(null);
  const previewDiscRef = useRef<HTMLDivElement>(null);
  const previewArtRef = useRef<HTMLDivElement>(null);
  const previewWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = glCanvasRef.current;
    if (!root || !canvas) return;

    const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isAutoStart =
      skipIntro || new URLSearchParams(window.location.search).get('autostart') === '1';

    root.querySelectorAll('[data-split]').forEach((el) => splitWordsInContainer(el, 'wi'));
    root.querySelectorAll('[data-words]').forEach((el) => splitWordsInContainer(el, 'w'));

    // Preload journal imagery and mount mobile work medallions
    JOURNAL_STORIES.forEach((story) => {
      const im = new Image();
      im.referrerPolicy = 'no-referrer';
      im.src = photoURL(story.artKey);
      im.decode?.().catch(() => {});
    });
    WORK_PIECES.forEach((piece) => {
      const artBox = root.querySelector(`.work[data-id="${piece.id}"] .work__art`) as HTMLElement | null;
      if (artBox) artBox.innerHTML = workArtHTML(piece.artKey, false);
    });

    const onImgError = (e: Event) => {
      const im = e.target as HTMLImageElement | null;
      if (im?.tagName === 'IMG' && im.dataset.k) {
        const box = im.closest('.preview__art, .work__art');
        const key = im.dataset.k as StoryArtKey;
        if (box && FALLBACK_SVG[key]) box.innerHTML = FALLBACK_SVG[key]();
      }
    };
    root.addEventListener('error', onImgError, true);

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

    let isSoftwareGl = false;
    let DPR = Math.min(devicePixelRatio || 1, 1.5);
    if (renderer) {
      const gl = renderer.getContext();
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const rStr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
      isSoftwareGl = /SwiftShader|llvmpipe|Software|Mesa/i.test(rStr);
      DPR = isSoftwareGl ? 1 : Math.min(devicePixelRatio || 1, 1.5);
      renderer.setPixelRatio(DPR);
      renderer.setClearColor(0x000000, 0);
      renderer.autoClear = false;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.NeutralToneMapping;
      renderer.setSize(innerWidth, innerHeight, false);
    }

    const sceneF = new THREE.Scene();
    const camF = new THREE.OrthographicCamera(0, innerWidth, innerHeight, 0, -10, 10);
    const ptr: PointerState = { x: innerWidth / 2, y: innerHeight / 2, vx: 0, wind: 0, active: false };
    const onPointerMove = (e: PointerEvent) => {
      ptr.vx = e.clientX - ptr.x;
      ptr.x = e.clientX;
      ptr.y = e.clientY;
      ptr.active = true;
    };
    addEventListener('pointermove', onPointerMove, { passive: true });

    const fireEls = [...root.querySelectorAll('[data-fire]')] as HTMLElement[];
    const fires = fireEls.map(
      (el) =>
        new FireText(el, sceneF, DPR, {
          sparks: el.dataset.fire === 'cta' ? 60 : isSoftwareGl ? 50 : 85,
        })
    );
    const fireOf = (key: string) => fires.find((f) => f.key === key);

    let ambientOrbit: AmbientScene | null = null;
    if (renderer) {
      ambientOrbit = new AmbientScene(renderer, isSoftwareGl);
    }

    const heroEl = root.querySelector('.hero') as HTMLElement | null;
    const heroFire = fireOf('hero');
    const hero1Fire = fireOf('hero1');
    const hero2Fire = fireOf('hero2');
    const ctaFire = fireOf('cta');
    const heroFires = [heroFire, hero1Fire, hero2Fire].filter((f): f is FireText => Boolean(f));

    let heroLive = isAutoStart;
    const heroCtls: Array<ReturnType<typeof animate>> = [];

    const lightHero = (delay = 0) => {
      heroCtls.forEach((c) => c.stop());
      heroCtls.length = 0;
      heroFires.forEach((f) => {
        const ctl = animate(f.ignite, 1, {
          duration: 3.6 * (1 - f.ignite * 0.8),
          ease: [0.45, 0, 0.35, 1],
          delay,
          onUpdate: (v) => {
            f.ignite = v;
          },
        });
        heroCtls.push(ctl);
      });
    };

    const setHeroImmediate = () => {
      heroFires.forEach((f) => {
        f.reveal = 1;
        f.ignite = 1;
      });
      if (ambientOrbit) ambientOrbit.start = performance.now() / 1000 - 3.5;
      root.querySelectorAll('.hero .live, .hero__foot > *').forEach((el) => {
        (el as HTMLElement).style.opacity = '1';
      });
      root.querySelectorAll('.hero__line .wi').forEach((el) => {
        (el as HTMLElement).style.transform = 'translateY(0%)';
      });
    };

    const startHeroEntrance = () => {
      if (ambientOrbit) ambientOrbit.start = performance.now() / 1000 + 0.5;
      heroFires.forEach((f) => {
        f.reveal = 0;
        f.ignite = 0;
        animate(0, 1, {
          duration: 1.3,
          ease: EASE,
          delay: 0.15,
          onUpdate: (v) => {
            f.reveal = v;
          },
        });
      });
      animate('.hero .live', { opacity: [0, 1], y: [-12, 0] }, { duration: 0.9, ease: EASE, delay: 0.35 });
      animate(
        '.hero__line .wi',
        { y: ['110%', '0%'] },
        { duration: 1.0, ease: EASE, delay: stagger(0.04, { startDelay: 0.45 }) }
      );
      animate(
        '.hero__foot > *',
        { opacity: [0, 1], y: [18, 0] },
        { duration: 0.95, ease: EASE, delay: stagger(0.1, { startDelay: 0.65 }) }
      );
      lightHero(0.85);
      heroLive = true;
      onIntroComplete();
    };

    if (isAutoStart) {
      setHeroImmediate();
      onIntroComplete();
    } else {
      root.querySelectorAll('.hero .live, .hero__foot > *').forEach((el) => {
        (el as HTMLElement).style.opacity = '0';
      });
      root.querySelectorAll('.hero__line .wi').forEach((el) => {
        (el as HTMLElement).style.transform = 'translateY(110%)';
      });
      heroFires.forEach((f) => {
        f.reveal = 0;
        f.ignite = 0;
      });
    }

    const onLoaderDone = () => {
      startHeroEntrance();
    };
    window.addEventListener('panditji:intro', onLoaderDone);

    let disposed = false;
    const fontsPromise = Promise.all([
      document.fonts.load('800 160px "Bricolage Grotesque"'),
      document.fonts.load('400 160px "Yatra One"'),
      document.fonts.load('700 36px "Amita"'),
      document.fonts.load('italic 48px "Instrument Serif"'),
      document.fonts.load('500 12px "DM Mono"'),
    ])
      .catch(() => {})
      .then(() => document.fonts.ready);

    const navEl = document.querySelector('.nav') as HTMLElement | null;
    let heroMetric = { pageTop: 0, height: innerHeight };
    let navHeight = navEl?.offsetHeight || 72;
    let heroScrollP = 0;

    const measureHeroMetrics = () => {
      if (heroEl) {
        const r = heroEl.getBoundingClientRect();
        heroMetric = {
          pageTop: r.top + window.scrollY,
          height: r.height || innerHeight,
        };
      }
      navHeight = navEl?.offsetHeight || 72;
      const heroShiftY = heroScrollP * 0.24 * innerHeight;
      fires.forEach((f) => f.measureLayout(heroShiftY));
    };

    fontsPromise.then(() => {
      if (disposed) return;
      measureHeroMetrics();
      const heroShiftY = heroScrollP * 0.24 * innerHeight;
      fires.forEach((f) => f.build(heroShiftY));
      if (heroLive && heroFires.some((f) => (f.layout?.width || 0) > 4 && f.ignite < 0.98)) {
        lightHero(0.1);
      }
      if (renderer && !isSoftwareGl) {
        if (ambientOrbit) renderer.compile(ambientOrbit.scene, ambientOrbit.cam);
        renderer.compile(sceneF, camF);
      }
      window.dispatchEvent(new CustomEvent('panditji:webgl-ready'));
    });

    const clock = { last: performance.now() / 1000 };
    let rafId = 0;
    let swTimer = 0;
    let syncTimer = 0;

    const afterDraw = (gl: WebGLRenderingContext | WebGL2RenderingContext, cb: () => void) => {
      if (!isSoftwareGl || !('fenceSync' in gl)) {
        cb();
        return;
      }
      const gl2 = gl as WebGL2RenderingContext;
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
          syncTimer = window.setTimeout(poll, 4);
        } else {
          gl2.deleteSync(sync);
          cb();
        }
      };
      poll();
    };

    const centerEl = root.querySelector('.hero__center') as HTMLElement | null;
    const lineEl = root.querySelector('.hero__line') as HTMLElement | null;
    let lastHeroP = -1;

    const renderFrame = (t: number, dt: number) => {
      if (!renderer || !heroEl) return;
      const curScrollX = window.scrollX;
      const curScrollY = window.scrollY;
      const heroTop = heroMetric.pageTop - curScrollY;
      const heroBottom = heroTop + heroMetric.height;
      const liveHeroP = clamp(-heroTop / Math.max(1, heroMetric.height));
      heroScrollP = liveHeroP;
      const heroShiftY = liveHeroP * 0.24 * innerHeight;

      if (liveHeroP <= 0.002) {
        if (lastHeroP !== 0) {
          lastHeroP = 0;
          if (centerEl) centerEl.style.transform = 'translate3d(0, 0, 0)';
          if (lineEl) lineEl.style.opacity = '1';
        }
      } else if (Math.abs(liveHeroP - lastHeroP) > 0.0005) {
        lastHeroP = liveHeroP;
        if (centerEl) centerEl.style.transform = `translate3d(0, ${(liveHeroP * 24).toFixed(2)}vh, 0)`;
        if (lineEl) lineEl.style.opacity = (1 - map(liveHeroP, 0.06, 0.42)).toFixed(3);
      }
      const curBoost = map(liveHeroP, 0.02, 0.5) * 0.9;
      const curBurn = map(liveHeroP, 0.14, 0.58);
      for (const f of heroFires) {
        f.boost = curBoost;
        f.burn = curBurn;
      }

      ptr.wind = lerp(ptr.wind, clamp(ptr.vx * 0.05, -1, 1), 0.08);
      ptr.vx *= 0.85;

      renderer.clear();
      if (heroBottom > -80 && ambientOrbit) {
        ambientOrbit.update(t, dt, heroTop, heroMetric.height, ptr, navHeight);
        renderer.render(ambientOrbit.scene, ambientOrbit.cam);
      }
      let anyFire = false;
      for (const f of fires) {
        f.update(t * (RM ? 0.4 : 1), dt, ptr, RM, curScrollX, curScrollY, heroShiftY);
        anyFire = anyFire || f.visible;
      }
      if (anyFire) {
        renderer.clearDepth();
        renderer.render(sceneF, camF);
      }
    };

    const scheduleLoop = () => {
      if (disposed) return;
      if (isSoftwareGl && renderer) {
        afterDraw(renderer.getContext(), () => {
          if (!disposed) {
            swTimer = window.setTimeout(() => {
              if (!disposed) rafId = requestAnimationFrame(loop);
            }, 16);
          }
        });
      } else {
        rafId = requestAnimationFrame(loop);
      }
    };

    const loop = (now: number) => {
      if (disposed) return;
      const t = now / 1000;
      const dt = Math.min(0.05, t - clock.last);
      clock.last = t;
      renderFrame(t, dt);
      scheduleLoop();
    };
    rafId = requestAnimationFrame(loop);

    let rszTimer = 0;
    const onResize = () => {
      clearTimeout(rszTimer);
      rszTimer = window.setTimeout(() => {
        if (disposed || !renderer) return;
        renderer.setSize(innerWidth, innerHeight, false);
        if (ambientOrbit) {
          ambientOrbit.cam.aspect = innerWidth / Math.max(1, innerHeight);
          ambientOrbit.cam.updateProjectionMatrix();
        }
        camF.right = innerWidth;
        camF.top = innerHeight;
        camF.updateProjectionMatrix();
        measureHeroMetrics();
        const heroShiftY = heroScrollP * 0.24 * innerHeight;
        fires.forEach((f) => f.build(heroShiftY));
        if (heroLive && heroEl && heroMetric.pageTop + heroMetric.height - window.scrollY > 80) {
          lightHero(0.05);
        }
      }, 120);
    };
    addEventListener('resize', onResize);

    const heroClickTargets = [...root.querySelectorAll('.hero__word, .hero__word-pair')] as HTMLElement[];
    const onHeroStoke = (e: PointerEvent) => {
      heroFires.forEach((f) => {
        if (f.ignite < 0.4 || f.burnS > 0.3) return;
        f.burst();
      });
      if (ambientOrbit) {
        ambientOrbit.shockAt = { x: e.clientX, y: e.clientY, done: new Set() };
      }
    };
    heroClickTargets.forEach((el) => el.addEventListener('pointerdown', onHeroStoke));

    const heroTitleEl = root.querySelector('.hero__title') || heroEl || root;
    const stopHeroWatch = inView(
      heroTitleEl,
      () => {
        if (heroLive && heroFires.some((f) => f.ignite < 0.98)) lightHero(0.05);
      },
      { amount: 0.1 }
    );

    let stopCtaWatch = () => {};
    const ctaWordEl = root.querySelector('.cta__word');
    if (ctaWordEl && ctaFire) {
      let ctaCtl: ReturnType<typeof animate> | null = null;
      const st = { v: 0 };
      const setCta = (v: number) => {
        st.v = v;
        ctaFire.ignite = v;
      };
      stopCtaWatch = inView(
        ctaWordEl,
        () => {
          ctaCtl?.stop();
          ctaCtl = animate(st.v, 1, { duration: 3.0, ease: [0.45, 0, 0.35, 1], onUpdate: setCta });
          return () => {
            ctaCtl?.stop();
            ctaCtl = animate(st.v, 0, { duration: 0.5, onUpdate: setCta });
          };
        },
        { amount: 0.4 }
      );
    }

    const cleanups: Array<() => void> = [];
    const onEnterOnce = (el: Element, enter: () => void, opts = { amount: 0.15 }) => {
      let triggered = false;
      const stop = inView(
        el,
        () => {
          if (triggered) return;
          triggered = true;
          enter();
          stop();
        },
        opts
      );
      cleanups.push(stop);
    };

    root.querySelectorAll('[data-split]').forEach((el) => {
      if (el.closest('.hero')) return;
      const words = [...el.querySelectorAll('.wi')] as HTMLElement[];
      words.forEach((w) => {
        w.style.transform = 'translateY(110%)';
      });
      onEnterOnce(
        el,
        () => animate(words, { y: ['110%', '0%'] }, { duration: 0.55, ease: EASE, delay: stagger(0.03) }),
        { amount: 0.01 }
      );
    });

    root.querySelectorAll('[data-reveal], .work, .journal__card, .stat').forEach((el) => {
      const hEl = el as HTMLElement;
      hEl.style.opacity = '0.45';
      onEnterOnce(
        el,
        () => animate(el, { opacity: [0.45, 1], y: [14, 0] }, { duration: 0.42, ease: EASE }),
        { amount: 0.01 }
      );
    });

    const manifestoP = root.querySelector('.manifesto p');
    if (manifestoP) {
      const words = [...manifestoP.querySelectorAll('.w')] as HTMLElement[];
      cleanups.push(
        scroll(
          (v: number) => {
            const n = v * words.length * 1.1;
            words.forEach((w, i) => {
              w.style.opacity = String(0.13 + 0.87 * clamp(n - i));
            });
          },
          { target: manifestoP, offset: ['start 0.85', 'end 0.5'] }
        )
      );
    }

    root.querySelectorAll('[data-count]').forEach((el) => {
      const hEl = el as HTMLElement;
      const to = +(hEl.dataset.count || 0);
      const dec = +(hEl.dataset.dec || 0);
      const pad = +(hEl.dataset.pad || 0);
      const fmt = (v: number) => {
        const s = v.toFixed(dec);
        return pad ? s.padStart(pad, '0') : s;
      };
      el.textContent = fmt(0);
      onEnterOnce(
        el,
        () => {
          animate(0, to, {
            duration: 1.5,
            ease: EASE,
            onUpdate: (v) => {
              el.textContent = fmt(v);
            },
          });
        },
        { amount: 0.35 }
      );
    });

    // Hero scroll parallax, subtitle fade, and fire burn are synchronized directly inside renderFrame

    const trackEl = root.querySelector('.band__track');
    const ringEl = root.querySelector('.badge .badge__ring');
    let lastScrollY = scrollY;
    let marqRate = 1;
    let badgeRate = 1;
    let animTickRaf = 0;
    const tickVelocity = () => {
      if (disposed) return;
      const dy = scrollY - lastScrollY;
      lastScrollY = scrollY;
      const targetMarq = (dy < -0.5 ? -1 : 1) * (1 + Math.min(Math.abs(dy) * 0.12, 4));
      marqRate = lerp(marqRate, targetMarq, 0.14);
      const trackAnim = trackEl?.getAnimations()[0];
      if (trackAnim && !RM) trackAnim.playbackRate = marqRate;

      badgeRate = lerp(badgeRate, 1 + Math.min(Math.abs(dy) * 0.35, 9), 0.12);
      const ringAnim = ringEl?.getAnimations()[0];
      if (ringAnim && !RM) ringAnim.playbackRate = badgeRate;

      if (Math.abs(dy) > 0.2 || Math.abs(marqRate - 1) > 0.02 || Math.abs(badgeRate - 1) > 0.02) {
        animTickRaf = requestAnimationFrame(tickVelocity);
      } else {
        marqRate = 1;
        badgeRate = 1;
        if (trackAnim && !RM) trackAnim.playbackRate = 1;
        if (ringAnim && !RM) ringAnim.playbackRate = 1;
        animTickRaf = 0;
      }
    };
    const onScrollVel = () => {
      if (!animTickRaf && !disposed) {
        animTickRaf = requestAnimationFrame(tickVelocity);
      }
    };
    addEventListener('scroll', onScrollVel, { passive: true });

    const pv = previewWrapRef.current;
    const disc = previewDiscRef.current;
    const art = previewArtRef.current;
    const workList = root.querySelector('.work__list');
    let pvRaf = 0;
    const st = { x: 0, y: 0, tx: 0, ty: 0, on: false, key: '' };
    const canHover = matchMedia('(hover: hover)').matches;
    const follow = () => {
      if (disposed) return;
      const px = st.x;
      st.x = lerp(st.x, st.tx, 0.18);
      st.y = lerp(st.y, st.ty, 0.18);
      if (pv) {
        pv.style.transform = `translate3d(${st.x}px,${st.y}px,0) rotate(${clamp((st.x - px) * 0.6, -14, 14)}deg)`;
      }
      if (st.on || Math.abs(st.tx - st.x) > 0.3 || Math.abs(st.ty - st.y) > 0.3) {
        pvRaf = requestAnimationFrame(follow);
      } else {
        pvRaf = 0;
      }
    };
    const onWorkPtrMove = (e: PointerEvent) => {
      st.tx = e.clientX;
      st.ty = e.clientY;
      if (st.on && !pvRaf && !disposed) pvRaf = requestAnimationFrame(follow);
    };
    addEventListener('pointermove', onWorkPtrMove, { passive: true });
    if (pv && disc && art && workList) {
      const workEls = [...workList.querySelectorAll('.work')] as HTMLElement[];
      workEls.forEach((d) => {
        const enter = (e: PointerEvent) => {
          if (!canHover) return;
          const key = (d.dataset.art || 'personal') as WorkArtKey;
          if (st.key !== key) {
            st.key = key;
            art.innerHTML = workArtHTML(key);
            animate(art, { rotate: [-14, 0], scale: [0.74, 1] }, { type: 'spring', stiffness: 260, damping: 16 });
          }
          if (!st.on) {
            st.on = true;
            st.x = st.tx = e.clientX;
            st.y = st.ty = e.clientY;
            animate(disc, { scale: [0, 1], opacity: [0, 1] }, { type: 'spring', stiffness: 300, damping: 22 });
          }
          if (!pvRaf && !disposed) pvRaf = requestAnimationFrame(follow);
        };
        d.addEventListener('pointerenter', enter);
      });
      workList.addEventListener('pointerleave', () => {
        st.on = false;
        animate(disc, { scale: 0, opacity: 0 }, { duration: 0.35, ease: EASE });
      });
    }

    const cloth = mountClothReceipt(root, RM, isSoftwareGl);
    const stopWind = mountWindReviews(root, RM, isSoftwareGl);

    const howEl = root.querySelector('.how') as HTMLElement | null;
    const ticketEl = root.querySelector('.ticket') as HTMLElement | null;
    const stampEl = root.querySelector('.stamp') as HTMLElement | null;
    const barEl = root.querySelector('.eta__track i') as HTMLElement | null;
    const bikeEl = root.querySelector('.eta__bike') as HTMLElement | null;
    const statusEl = root.querySelector('.eta-min') as HTMLElement | null;
    const ticketLines = [...root.querySelectorAll('.ticket > .tl')] as HTMLElement[];
    const steps = [...root.querySelectorAll('.step')] as HTMLElement[];

    if (howEl && ticketEl && stampEl && barEl && bikeEl && statusEl) {
      let stamped = false;
      let active = 0;
      cleanups.push(
        scroll(
          (p: number) => {
            ticketEl.style.setProperty('--hide', ((1 - map(p, 0.02, 0.5)) * 100).toFixed(2) + '%');
            ticketLines.forEach((l, i) => {
              const at = 0.05 + i * (0.44 / ticketLines.length);
              const o = map(p, at, at + 0.04);
              l.style.opacity = String(o);
              l.style.transform = `translateY(${((1 - o) * 8).toFixed(2)}px)`;
            });
            const s = p > 0.58;
            if (s !== stamped) {
              stamped = s;
              if (s) {
                animate(
                  stampEl,
                  { opacity: [0, 1], scale: [2.8, 1], rotate: [-32, -12] },
                  { type: 'spring', stiffness: 520, damping: 26 }
                );
                if (cloth.kick) {
                  setTimeout(cloth.kick, 80);
                } else {
                  animate(ticketEl, { rotate: [0, -1.6, 1, 0], x: [0, -5, 3, 0] }, { duration: 0.42, delay: 0.08 });
                }
              } else {
                animate(stampEl, { opacity: 0, scale: 1.5 }, { duration: 0.2 });
              }
            }
            const eta = map(p, 0.66, 0.95);
            barEl.style.width = eta * 100 + '%';
            bikeEl.style.left = eta * 100 + '%';
            statusEl.textContent = eta >= 1 ? 'live now' : 'day 0' + Math.max(1, Math.round(4 - eta * 3));
            const idx = p < 0.34 ? 0 : p < 0.66 ? 1 : 2;
            if (idx !== active) {
              active = idx;
              steps.forEach((stEl, i) => stEl.classList.toggle('on', i === idx));
            }
          },
          { target: howEl, offset: ['start start', 'end end'] }
        )
      );
    }

    const slotEl = root.querySelector('.live__slot') as HTMLElement | null;
    const itemEl = root.querySelector('.live__item') as HTMLElement | null;
    let tickerTimer = 0;
    let tickerIdx = 0;
    if (slotEl && itemEl) {
      const syncSlotWidth = () => {
        if (!disposed && slotEl && itemEl) {
          const w = Math.max(120, Math.ceil(itemEl.scrollWidth) + 6);
          slotEl.style.width = w + 'px';
        }
      };
      syncSlotWidth();
      document.fonts.ready.then(syncSlotWidth);
      tickerTimer = window.setInterval(async () => {
        if (disposed) return;
        tickerIdx = (tickerIdx + 1) % TICKER_ITEMS.length;
        await animate(itemEl, { y: ['0%', '-115%'], opacity: [1, 0] }, { duration: 0.25, ease: [0.76, 0, 0.24, 1] });
        if (disposed) return;
        itemEl.textContent = TICKER_ITEMS[tickerIdx];
        const nextW = Math.max(120, Math.ceil(itemEl.scrollWidth) + 6);
        animate(slotEl, { width: nextW + 'px' }, { duration: 0.42, ease: EASE });
        animate(itemEl, { y: ['115%', '0%'], opacity: [0, 1] }, { duration: 0.42, ease: EASE });
      }, 3200);
    }

    return () => {
      disposed = true;
      window.removeEventListener('panditji:intro', onLoaderDone);
      root.removeEventListener('error', onImgError, true);
      removeEventListener('pointermove', onPointerMove);
      removeEventListener('pointermove', onWorkPtrMove);
      removeEventListener('scroll', onScrollVel);
      removeEventListener('resize', onResize);
      heroClickTargets.forEach((el) => el.removeEventListener('pointerdown', onHeroStoke));
      cancelAnimationFrame(rafId);
      cancelAnimationFrame(animTickRaf);
      cancelAnimationFrame(pvRaf);
      clearTimeout(swTimer);
      clearTimeout(syncTimer);
      clearTimeout(rszTimer);
      clearInterval(tickerTimer);
      stopHeroWatch();
      stopCtaWatch();
      cleanups.forEach((fn) => fn());
      cloth.dispose();
      stopWind();
      fires.forEach((f) => f.dispose());
      ambientOrbit?.dispose();
      renderer?.dispose();
    };
  }, [onIntroComplete, skipIntro]);

  const rowA = [...QUOTES, ...QUOTES];
  const rotatedQuotes = [...QUOTES.slice(3), ...QUOTES.slice(0, 3)];
  const rowB = [...rotatedQuotes, ...rotatedQuotes];

  return (
    <div ref={rootRef}>
      <canvas ref={glCanvasRef} id="gl" aria-hidden="true" />

      {/* ══ hero ══ */}
      <section className="hero" id="top">
        <div className="hero__center">
          <h1 className="hero__title">
            <span className="hero__word hero__word--single">
              <span className="fire" data-fire="hero">
                Avinash Pandit
              </span>
              <i className="bl" />
            </span>
            <span className="hero__word-pair" aria-hidden="true">
              <span className="hero__word-line">
                <span className="fire" data-fire="hero1">
                  Avinash
                </span>
                <i className="bl" />
              </span>
              <span className="hero__word-line">
                <span className="fire" data-fire="hero2">
                  Pandit
                </span>
                <i className="bl" />
              </span>
            </span>
            <span className="hero__line" data-split>
              Somewhere Between Lost and Free, I Am <em>Albatross</em>
            </span>
          </h1>
          <div className="live label">
            <i />
            <span>{PROFILE.city}, J&amp;K · {PROFILE.pincode}</span>
            <span className="live__slot">
              <span className="live__item">{TICKER_ITEMS[0]}</span>
            </span>
          </div>
        </div>
        <div className="hero__foot">
          <div className="hero__meta label">
            <span>
              <b>25 yrs</b>Dev &amp; Data Scientist
            </span>
            <span>
              <b>24+</b>Stories shipped
            </span>
          </div>
          <div className="cue label">
            Scroll
            <span />
          </div>
          <button
            type="button"
            className="badge"
            onClick={() => onNavigate('work')}
            aria-label="See the work archive"
          >
            <svg className="badge__ring" viewBox="0 0 120 120" aria-hidden="true">
              <defs>
                <path id="badgeRing" d="M60 60 m-47 0 a47 47 0 1 1 94 0 a47 47 0 1 1 -94 0" />
              </defs>
              <text fontFamily="DM Mono, monospace" fontSize="9.5" fontWeight="500" fill="currentColor">
                <textPath href="#badgeRing" textLength="293" lengthAdjust="spacing">
                  SEE THE WORK · OPEN FOR COLLAB ·{' '}
                </textPath>
              </text>
            </svg>
            <span className="badge__core">
              <svg viewBox="0 0 12 12" aria-hidden="true">
                <path
                  d="M2.5 9.5 9.5 2.5M4 2.5h5.5V8"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          </button>
        </div>
      </section>

      {/* ══ marquee ══ */}
      <div className="band" aria-hidden="true">
        <div className="band__track">
          {[0, 1].map((dup) => (
            <span key={dup}>
              Essays{' '}
              <svg viewBox="0 0 20 20">
                <path d="M10 0v20M0 10h20M2.9 2.9l14.2 14.2M17.1 2.9 2.9 17.1" stroke="currentColor" strokeWidth="3" />
              </svg>{' '}
              <em>hand-set</em>{' '}
              <svg viewBox="0 0 20 20">
                <path d="M10 0v20M0 10h20M2.9 2.9l14.2 14.2M17.1 2.9 2.9 17.1" stroke="currentColor" strokeWidth="3" />
              </svg>{' '}
              Projects{' '}
              <svg viewBox="0 0 20 20">
                <path d="M10 0v20M0 10h20M2.9 2.9l14.2 14.2M17.1 2.9 2.9 17.1" stroke="currentColor" strokeWidth="3" />
              </svg>{' '}
              <em>shipped-live</em>{' '}
              <svg viewBox="0 0 20 20">
                <path d="M10 0v20M0 10h20M2.9 2.9l14.2 14.2M17.1 2.9 2.9 17.1" stroke="currentColor" strokeWidth="3" />
              </svg>
            </span>
          ))}
        </div>
      </div>

      {/* ══ first-person about block ══ */}
      <section className="sec manifesto" id="about-intro">
        <div className="eyebrow label">About me · {PROFILE.role}</div>
        <p data-words>
          I build software, model data, and write slow from Machine Domana, Jammu —{' '}
          <em>turning field notes into living work.</em>
        </p>
        <div className="manifesto__foot label" data-reveal>
          <span>Age {PROFILE.age} · {PROFILE.role}</span>
          <span>24+ published stories</span>
          <span>WhatsApp {PROFILE.whatsapp}</span>
          <span>{PROFILE.address}</span>
        </div>
      </section>

      {/* ══ selected work ══ */}
      <section className="sec" id="work" style={{ paddingTop: 0 }}>
        <div className="section__head">
          <div>
            <div className="eyebrow label">Published &amp; active</div>
            <h2 className="h2" data-split>
              Selected <em>work</em>
            </h2>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'flex-start' }}>
            <p data-reveal>
              Six personal worlds, independent ventures, and digital builds shaped from Jammu. Open any category to explore platforms, areas of work, and links.
            </p>
            <button type="button" className="btn btn--ghost" onClick={() => onNavigate('work')}>
              See the work <ArrowIcon />
            </button>
          </div>
        </div>
        <div className="work__list">
          {WORK_PIECES.map((piece) => (
            <article
              key={piece.id}
              className="work"
              role="link"
              tabIndex={0}
              data-id={piece.id}
              data-art={piece.artKey}
              data-intensity={piece.intensity}
              onClick={() => onSelectPiece(piece.id, 'work-detail')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectPiece(piece.id, 'work-detail');
                }
              }}
              title={`Open ${piece.title} page`}
            >
              <span className="work__n">{piece.num}</span>
              <span className="work__art" />
              <div>
                <span className="work__name">
                  {piece.title}
                  {piece.badge && <span className="work__tag">{piece.badge}</span>}
                </span>
                <span className="work__desc">{piece.desc}</span>
              </div>
              <div className="work__meta">
                <SparkMeter intensity={piece.intensity} />
                <span className="work__year">{piece.shortTag}</span>
              </div>
            </article>
          ))}
        </div>
      </section>
      <div ref={previewWrapRef} className="preview" aria-hidden="true">
        <div ref={previewDiscRef} className="preview__disc">
          <div ref={previewArtRef} className="preview__art" />
        </div>
      </div>

      {/* ══ journal section (card-paper grid) ══ */}
      <section className="sec" id="journal" style={{ paddingTop: 0 }}>
        <div className="section__head">
          <div>
            <div className="eyebrow label">Field Notes &amp; Essays · Jammu</div>
            <h2 className="h2" data-split>
              The <em>Journal</em>
            </h2>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'flex-start' }}>
            <p data-reveal>
              Six worlds, countless stories. Notes from the journey of building, exploring, creating and learning.
            </p>
            <button type="button" className="btn btn--ghost" onClick={() => onNavigate('journal')}>
              Read full journal <ArrowIcon />
            </button>
          </div>
        </div>
        <div className="journal__grid">
          {JOURNAL_STORIES.map((story) => (
            <article
              key={story.id}
              className="card-paper journal__card"
              onClick={() => onSelectPiece(story.id, 'journal')}
              title={`Read ${story.title}`}
            >
              <div>
                <div className="journal__thumb" style={{ background: emblemBg(story.workArtKey) }}>
                  <WorkEmblem artKey={story.workArtKey} />
                </div>
                <div
                  className="flex items-center justify-between gap-3 mt-4 pb-3 border-b"
                  style={{ borderColor: 'var(--line)' }}
                >
                  <span className="label" style={{ color: 'var(--red)' }}>
                    {story.dateLabel}
                  </span>
                  <span className="font-mono text-xs uppercase tracking-wider" style={{ color: 'var(--deep)' }}>
                    {story.readTime}
                  </span>
                </div>
                <h3
                  className="font-extrabold tracking-tight leading-tight mt-3"
                  style={{ fontSize: 'clamp(21px, 1.8vw, 26px)', color: 'var(--deep)' }}
                >
                  {story.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--ink)', opacity: 0.86 }}>
                  {story.desc}
                </p>
              </div>
              <div className="flex items-center justify-between pt-2">
                <span className="label" style={{ color: 'var(--deep)' }}>
                  {story.num}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectPiece(story.id, 'journal');
                  }}
                  className="font-mono text-xs font-medium tracking-wider uppercase"
                  style={{ color: 'var(--red)' }}
                >
                  {story.ctaLabel}
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ══ the method & thermal slip ══ */}
      <section className="how" id="method">
        <div className="how__stick">
          <div>
            <div className="eyebrow label">The method</div>
            <h2 className="h2">
              Idea in.
              <br />
              <em>Story out.</em>
            </h2>
            <div className="steps">
              <div className="step on">
                <span className="step__n">01</span>
                <h3>Capture first</h3>
                <p>Field notes, sketches, and fragments land in a cotton pad on early walks across Jammu &amp; Kashmir.</p>
              </div>
              <div className="step">
                <span className="step__n">02</span>
                <h3>Refine &amp; build</h3>
                <p>Every draft is cut, typeset, and paired with interactive details until the cadence feels effortless.</p>
              </div>
              <div className="step">
                <span className="step__n">03</span>
                <h3>It ships</h3>
                <p>Written, edited, and out in the world — give or take, 4 days.</p>
              </div>
            </div>
          </div>
          <div className="ticketwrap">
            <div className="ticketshadow" aria-hidden="true" />
            <div className="ticketfloat">
              <div className="printer">
                <i />
              </div>
              <div className="paper">
                <div className="ticket">
                  <div className="tl tl--c tl--big">{PROFILE.brandMark}</div>
                  <div className="tl tl--c">JAMMU · ENTRY #042</div>
                  <div className="tl tl--c">24 DEC · 06:15</div>
                  <div className="tl tl--rule" />
                  <div className="tl">
                    <span>Personal Archive</span>
                    <span>@IM.AVISH</span>
                  </div>
                  <div className="tl">
                    <span>Northern Kings</span>
                    <span>RETAIL</span>
                  </div>
                  <div className="tl">
                    <span>Digital Lab</span>
                    <span>AI &amp; WEB</span>
                  </div>
                  <div className="tl">
                    <span>Markets &amp; Trading</span>
                    <span>STUDY</span>
                  </div>
                  <div className="tl tl--rule" />
                  <div className="tl tl--total">
                    <span>TOTAL</span>
                    <span>6 pieces</span>
                  </div>
                  <div className="tl tl--note">
                    <span>&quot;made slow, shipped fast&quot;</span>
                  </div>
                  <div className="tl eta">
                    <div style={{ width: '100%' }}>
                      <div className="eta__row">
                        <span>OUT FOR READING</span>
                        <b className="eta-min">live now</b>
                      </div>
                      <div className="eta__track">
                        <i />
                        <span className="eta__bike">
                          <svg viewBox="0 0 30 22">
                            <circle cx="6" cy="16" r="4.5" fill="none" stroke="currentColor" strokeWidth="2.2" />
                            <circle cx="24" cy="16" r="4.5" fill="none" stroke="currentColor" strokeWidth="2.2" />
                            <path
                              d="M6 16h8l4-8h5l1 8M13 8h6M9 4h7v4"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="stamp">
                    SHIPPED<small>JAMMU · 2026</small>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══ stats ══ */}
      <section className="sec stats-sec">
        <div className="eyebrow label">The numbers</div>
        <div className="stats">
          <div className="stat">
            <div className="stat__n">
              <span data-count="6">0</span>
              <sup>yrs</sup>
            </div>
            <div className="stat__l label">Years in the craft</div>
          </div>
          <div className="stat">
            <div className="stat__n">
              <span data-count="24">0</span>
              <sup>+</sup>
            </div>
            <div className="stat__l label">Stories published</div>
          </div>
          <div className="stat">
            <div className="stat__n">
              <span data-count="3" data-pad="2">
                00
              </span>
            </div>
            <div className="stat__l label">J&amp;K field desks</div>
          </div>
          <div className="stat">
            <div className="stat__n">
              <span data-count="4.2" data-dec="1">
                0
              </span>
              <sup>K</sup>
            </div>
            <div className="stat__l label">Readers &amp; subscribers</div>
          </div>
        </div>
      </section>

      {/* ══ what people say ══ */}
      <section className="reviews" id="voices">
        <div className="section__head">
          <div>
            <div className="eyebrow label">What people say</div>
            <h2 className="h2" data-split>
              Reader <em>notes.</em>
            </h2>
          </div>
          <p data-reveal>Reflections pinned from editors, designers, and fellow writers who followed the dispatches.</p>
        </div>
        <div className="rrow" style={{ gap: '18px' }}>
          {rowA.map(([q, who, role], idx) => (
            <figure key={`a-${idx}`} className="review">
              <q>{q}</q>
              <figcaption className="review__who">
                <span className="review__av">{who[0]}</span>
                <div>
                  {who}
                  <small>{role}</small>
                </div>
                <span className="stars" aria-label="Editorial note mark">
                  ★★★★★
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
        <div className="rrow" style={{ gap: '18px' }}>
          {rowB.map(([q, who, role], idx) => (
            <figure key={`b-${idx}`} className="review">
              <q>{q}</q>
              <figcaption className="review__who">
                <span className="review__av">{who[0]}</span>
                <div>
                  {who}
                  <small>{role}</small>
                </div>
                <span className="stars" aria-label="Editorial note mark">
                  ★★★★★
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* ══ work with me red CTA band ══ */}
      <section className="collab-band" aria-label="Work with me">
        <div className="collab-band__inner">
          <div>
            <div className="eyebrow label">Work with me · {PROFILE.availability}</div>
            <h2 className="h2" data-split>
              Let&apos;s build <em>together.</em>
            </h2>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'flex-start' }}>
            <p style={{ margin: 0, maxWidth: '38ch', opacity: 0.92 }}>
              Open for editorial commissions, web design &amp; front-end builds, and storytelling collaborations from {PROFILE.address}.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <button type="button" className="btn btn--cream" onClick={() => onNavigate('contact')}>
                Send a project brief <ArrowIcon />
              </button>
              <a
                href={`mailto:${PROFILE.email}`}
                className="font-mono text-xs uppercase tracking-widest underline"
                style={{ color: 'var(--cream)' }}
              >
                {PROFILE.email}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ══ cta ══ */}
      <section className="cta" id="contact-cta">
        <div className="eyebrow label" style={{ justifyContent: 'center' }}>
          {PROFILE.city} · {PROFILE.availability}
        </div>
        <h2 className="cta__title">
          <span className="cta__word">
            <span className="fire" data-fire="cta">
              WRITE?
            </span>
            <i className="bl" />
          </span>
          <span className="cta__line">The ink&apos;s still wet.</span>
        </h2>
        <button type="button" className="btn" onClick={() => onNavigate('contact')}>
          Work with {PROFILE.ownerName} <ArrowIcon />
        </button>
        <div className="cta__meta label">
          {PROFILE.address} · {PROFILE.email}
        </div>
      </section>
    </div>
  );
};
