import { useEffect, useRef, type FC } from 'react';
import { animate } from 'motion';
import { PROFILE } from '../data/portfolioData.ts';
import { BrandLogo } from './BrandMark.tsx';

const SPARKS = 30;
const STEPS = [
  'Lighting the spark',
  'Opening the field notebook',
  'Setting the margins',
  'Preparing the edition',
];
const EASE = [0.22, 1, 0.36, 1] as const;
const EASE_IO = [0.76, 0, 0.24, 1] as const;

interface BurnerLoaderProps {
  onFinish: () => void;
}

export const BurnerLoader: FC<BurnerLoaderProps> = ({ onFinish }) => {
  const loaderRef = useRef<HTMLDivElement>(null);
  const curtainRef = useRef<HTMLDivElement>(null);
  const flamesRef = useRef<SVGGElement>(null);
  const numRef = useRef<HTMLElement>(null);
  const stepRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const loader = loaderRef.current;
    const curtain = curtainRef.current;
    const flameG = flamesRef.current;
    const ldN = numRef.current;
    const ldStep = stepRef.current;
    if (!loader || !curtain || !flameG || !ldN || !ldStep) return;

    const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.body.classList.add('is-loading');

    const flameEls = [...flameG.querySelectorAll('.fl')] as SVGPathElement[];
    let stepShown = 0;
    let cancelled = false;
    let webglReady = false;

    const onWebglReady = () => {
      webglReady = true;
    };
    window.addEventListener('panditji:webgl-ready', onWebglReady);
    document.fonts.ready.then(() => {
      setTimeout(() => {
        webglReady = true;
      }, 150);
    });

    const setLoad = (v: number) => {
      if (cancelled || !ldN.isConnected) return;
      ldN.textContent = String(Math.round(v * 100));
      const lit = Math.floor(v * SPARKS + 1e-4);
      flameEls.forEach((f, i) => f.classList.toggle('on', i < lit));
      const s = Math.min(STEPS.length - 1, Math.floor(v * STEPS.length));
      if (s !== stepShown) {
        stepShown = s;
        animate(ldStep, { y: ['0%', '-110%'] }, { duration: 0.2, ease: EASE_IO }).then(() => {
          if (cancelled || !ldStep.isConnected) return;
          ldStep.textContent = STEPS[s];
          animate(ldStep, { y: ['110%', '0%'] }, { duration: 0.3, ease: EASE });
        });
      }
    };

    const run = async () => {
      const prog = { v: 0 };
      await animate(0, 0.86, {
        duration: RM ? 0.25 : 0.65,
        ease: [0.4, 0, 0.2, 1],
        onUpdate: (v) => {
          prog.v = v;
          setLoad(v);
        },
      });

      const deadline = Date.now() + 280;
      while (!webglReady && Date.now() < deadline && !cancelled) {
        await new Promise((r) => setTimeout(r, 35));
      }
      if (cancelled) return;

      await animate(prog.v, 1, { duration: RM ? 0.12 : 0.2, ease: EASE, onUpdate: setLoad });
      await new Promise((r) => setTimeout(r, 50));
      if (cancelled) return;

      flameEls.forEach((f) => f.classList.add('flare'));
      await animate('.loader__mid', { scale: [1, 0.94], opacity: [1, 0] }, { duration: 0.22, ease: EASE_IO });
      if (cancelled) return;

      animate(
        loader,
        {
          y: ['0%', '-100%'],
          borderBottomLeftRadius: ['50% 0%', '50% 18%'],
          borderBottomRightRadius: ['50% 0%', '50% 18%'],
        },
        { duration: 0.56, ease: EASE_IO }
      );
      window.setTimeout(() => {
        if (!cancelled) window.dispatchEvent(new CustomEvent('panditji:intro'));
      }, 220);

      await animate(
        curtain,
        {
          y: ['0%', '-100%'],
          borderBottomLeftRadius: ['50% 0%', '50% 18%'],
          borderBottomRightRadius: ['50% 0%', '50% 18%'],
        },
        { duration: 0.56, ease: EASE_IO, delay: 0.06 }
      );
      if (cancelled) return;

      document.body.classList.remove('is-loading');
      onFinish();
    };

    run();

    return () => {
      cancelled = true;
      window.removeEventListener('panditji:webgl-ready', onWebglReady);
      document.body.classList.remove('is-loading');
    };
  }, [onFinish]);

  return (
    <>
      <div ref={curtainRef} className="curtain" aria-hidden="true" />
      <div ref={loaderRef} className="loader" role="status" aria-live="polite">
        <div className="loader__top">
          <BrandLogo />
          <span className="label">Stories &amp; Craft · {PROFILE.city}</span>
        </div>
        <div className="loader__mid">
          <div className="burner">
            <svg viewBox="-130 -130 260 260" aria-hidden="true">
              <circle className="burner__ring" r="66" />
              <g ref={flamesRef} className="burner__flames">
                {Array.from({ length: SPARKS }, (_, i) => (
                  <g key={i} transform={`rotate(${(i / SPARKS) * 360}) translate(0 -74)`}>
                    <path className="fl" d="M0 0 C-7 -7 -6 -19 0 -30 C6 -19 7 -7 0 0 Z" />
                  </g>
                ))}
              </g>
            </svg>
            <div className="burner__num">
              <span>
                <b ref={numRef} className="ld-n">
                  0
                </b>
                <sup>%</sup>
              </span>
            </div>
          </div>
          <p className="loader__line">Sparking the studio</p>
          <div className="loader__step label">
            <span ref={stepRef} className="ld-step">
              Lighting the spark
            </span>
          </div>
        </div>
        <div className="loader__bot">
          <span className="label">{PROFILE.address}</span>
          <span className="label">{PROFILE.availability}</span>
        </div>
      </div>
    </>
  );
};
