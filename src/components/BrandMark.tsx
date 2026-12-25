import type { FC } from 'react';
import { PROFILE, type WorkArtKey } from '../data/portfolioData.ts';

export const SparkSvg: FC<{ animated?: boolean }> = ({ animated = false }) => {
  if (!animated) {
    return (
      <svg viewBox="0 0 20 25" aria-hidden="true">
        <path
          d="M10 .8c1.3 4.4 7.6 7.3 7.6 13.8A7.6 7.6 0 0 1 10 22.2a7.6 7.6 0 0 1-7.6-7.6c0-3.4 1.8-5.6 3.5-7.4.4 2.4 1.6 3.7 3.2 4.2C8.6 8 9 4.1 10 .8z"
          fill="currentColor"
        />
      </svg>
    );
  }

  return (
    <svg className="logo__flame" viewBox="0 -4 20 29" aria-hidden="true">
      <defs>
        <linearGradient id="navFlameOuter" x1="0.5" y1="1" x2="0.5" y2="0">
          <stop offset="0%" stopColor="#A61812" />
          <stop offset="48%" stopColor="#E63917" />
          <stop offset="82%" stopColor="#FF7A18" />
          <stop offset="100%" stopColor="#FFD147" />
        </linearGradient>
        <linearGradient id="navFlameCore" x1="0.5" y1="1" x2="0.5" y2="0">
          <stop offset="0%" stopColor="#FF7A18" />
          <stop offset="60%" stopColor="#FFD147" />
          <stop offset="100%" stopColor="#FFF7D1" />
        </linearGradient>
      </defs>
      <path
        className="logo__flame-outer"
        d="M10 .8c1.3 4.4 7.6 7.3 7.6 13.8A7.6 7.6 0 0 1 10 22.2a7.6 7.6 0 0 1-7.6-7.6c0-3.4 1.8-5.6 3.5-7.4.4 2.4 1.6 3.7 3.2 4.2C8.6 8 9 4.1 10 .8z"
        fill="url(#navFlameOuter)"
      />
      <path
        className="logo__flame-core"
        d="M10.1 8.4c.9 2.6 3.8 4.4 3.8 8a3.9 3.9 0 0 1-7.8 0c0-1.9.9-3.1 1.8-4.1.2 1.3.9 2 1.7 2.2-.2-1.8-.1-4.1.5-6.1z"
        fill="url(#navFlameCore)"
      />
      <circle className="logo__spark logo__spark--a" cx="7.2" cy="5.5" r="1.15" fill="#FFAE34" />
      <circle className="logo__spark logo__spark--b" cx="12.6" cy="4.2" r="0.95" fill="#FFD147" />
      <circle className="logo__spark logo__spark--c" cx="9.8" cy="2.6" r="0.85" fill="#FFF3B8" />
    </svg>
  );
};

export const BrandLogo: FC<{ className?: string; animated?: boolean; asVideo?: boolean }> = ({
  className = '',
  animated = false,
  asVideo = false,
}) => {
  if (asVideo) {
    return (
      <span className={`logo logo--video ${className}`.trim()}>
        <video
          className="logo__video"
          src="/assets/aistudio/new_final_b192d0be.mp4"
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          aria-hidden="true"
        />
      </span>
    );
  }

  return (
    <span className={`logo ${animated ? 'logo--animated' : ''} ${className}`.trim()}>
      <SparkSvg animated={animated} />
      <span className="logo__text">{PROFILE.brand}</span>
    </span>
  );
};

export const ArrowIcon: FC = () => (
  <span className="arrow" aria-hidden="true">
    <svg viewBox="0 0 12 12">
      <path
        d="M1 6h9M6.5 2.5 10 6l-3.5 3.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  </span>
);

export const SparkMeter: FC<{ intensity: number }> = ({ intensity }) => (
  <span className="work__meter" aria-hidden="true">
    {Array.from({ length: 4 }, (_, i) => (
      <svg key={i} viewBox="0 0 16 20" aria-hidden="true" className={i < intensity ? '' : 'off'}>
        <path
          d="M8 1.5c1 3.4 5.5 5.6 5.5 10.6a5.5 5.5 0 0 1-11 0c0-2.6 1.3-4.3 2.5-5.7.3 1.8 1.2 2.8 2.4 3.2-.4-2.6-.1-5.6.6-8.1z"
          fill="currentColor"
        />
      </svg>
    ))}
  </span>
);

export const emblemBg = (artKey: WorkArtKey): string => {
  switch (artKey) {
    case 'gaming':
      return '#000000';
    case 'retail':
      return '#140D08';
    case 'hospitality':
      return '#2A2B18';
    case 'digital':
      return '#FFFFFF';
    case 'markets':
      return '#161B22';
    case 'personal':
    default:
      return '#F0EEEB';
  }
};

export const WorkEmblem: FC<{ artKey: WorkArtKey; circle?: boolean }> = ({ artKey, circle = false }) => {
  switch (artKey) {
    case 'personal':
      return (
        <img
          src="/assets/aistudio/Hey__I_Am_Albatross_d49a1663.png"
          alt="Hey, I Am Albatross — Personal Archive"
          className={`w-full h-full ${circle ? 'object-cover' : 'img--contain'}`}
          style={circle ? { objectPosition: 'center 25%' } : undefined}
        />
      );
    case 'gaming':
      return (
        <img
          src="/assets/aistudio/InvincibleAvinash_fd0905ab.jpeg"
          alt="Invincible Avinash"
          className={`w-full h-full ${circle ? 'object-cover' : 'img--contain'}`}
          style={circle ? { objectPosition: '50% 44%' } : undefined}
        />
      );
    case 'retail':
      return (
        <img
          src="/assets/aistudio/Northern_Kings_Viking_Still_Life_51b9a4cb.png"
          alt="Northern Kings"
          className="w-full h-full object-cover object-center"
        />
      );
    case 'hospitality':
      return (
        <img
          src="/assets/aistudio/farmhouse_df738b14.jpeg"
          alt="Farmhouse Experiences"
          className="w-full h-full object-cover"
          style={{ objectPosition: circle ? '50% 42%' : '50% 46%' }}
        />
      );
    case 'digital':
      return (
        <img
          src="/assets/aistudio/Marble_Developer_with_Glowing_Laptop_1d8f4328.png"
          alt="Digital Lab"
          className={`w-full h-full ${circle ? 'object-cover' : 'img--contain'}`}
          style={circle ? { objectPosition: '50% 34%' } : undefined}
        />
      );
    case 'markets':
    default:
      return (
        <img
          src="/assets/aistudio/trading__81ff62f5.png"
          alt="Markets & Trading"
          className={`w-full h-full ${circle ? 'object-cover' : 'img--contain'}`}
          style={circle ? { objectPosition: '50% 38%' } : undefined}
        />
      );
  }
};

