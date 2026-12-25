import type { StoryArtKey, WorkArtKey } from '../data/portfolioData.ts';

let uid = 0;
const nid = () => 's' + uid++;

export const STORY_IMAGES: Record<StoryArtKey, { src: string; alt: string }> = {
  albatross: {
    src: '/src/assets/images/albatross_horizon_1798102401462.jpg',
    alt: 'Albatross gliding over misty Himalayan ridges above Jammu at golden hour dawn',
  },
  notebook: {
    src: '/src/assets/images/jammu_notebook_1798102403323.jpg',
    alt: 'Open cream cotton-paper field notebook with fountain pen and red bookmark ribbon',
  },
  tawi: {
    src: '/src/assets/images/tawi_dusk_1798102404053.jpg',
    alt: 'Misty valley river bend and warm amber village lights in Jammu and Kashmir at dusk',
  },
  study: {
    src: '/src/assets/images/typewriter_study_1798102403573.jpg',
    alt: 'Mechanical keys beside bound cream manuscripts under warm desk lamp light',
  },
  cedar: {
    src: '/src/assets/images/cedar_trail_1798102403608.jpg',
    alt: 'Warm sunbeams breaking through tall Himalayan deodar cedar trees in morning fog',
  },
  proofs: {
    src: '/src/assets/images/printed_proofs_1798102402757.jpg',
    alt: 'Letterpress cream booklet pages stamped with red vermilion ink marks and brass clips',
  },
};

export const FALLBACK_SVG: Record<StoryArtKey, () => string> = {
  albatross: () =>
    `<svg viewBox="0 0 200 200"><rect width="200" height="200" fill="#F3EADB"/><path d="M18 118c44-24 72 8 164-28" fill="none" stroke="#C8231A" stroke-width="5" stroke-linecap="round"/><path d="M56 76c18-16 32-12 44 2 14-14 28-14 44-2" fill="none" stroke="#3B0C08" stroke-width="4" stroke-linecap="round"/></svg>`,
  notebook: () =>
    `<svg viewBox="0 0 200 200"><rect width="200" height="200" fill="#FFF9EF"/><rect x="42" y="34" width="116" height="132" rx="8" fill="#E9DCC6" stroke="#3B0C08" stroke-width="3"/><path d="M100 34v144" stroke="#C8231A" stroke-width="4"/></svg>`,
  tawi: () =>
    `<svg viewBox="0 0 200 200"><rect width="200" height="200" fill="#240805"/><path d="M0 130c48-28 96 14 200-20v90H0z" fill="#7A1410"/><path d="M0 156c64-18 110 20 200-8" fill="none" stroke="#F3EADB" stroke-width="3"/></svg>`,
  study: () =>
    `<svg viewBox="0 0 200 200"><rect width="200" height="200" fill="#3B0C08"/><circle cx="100" cy="84" r="38" fill="#C8231A" opacity=".8"/><rect x="48" y="130" width="104" height="32" rx="4" fill="#F3EADB"/></svg>`,
  cedar: () =>
    `<svg viewBox="0 0 200 200"><rect width="200" height="200" fill="#E9DCC6"/><path d="M100 28l34 62H66zm0 42l44 74H56z" fill="#3B0C08"/><rect x="94" y="144" width="12" height="34" fill="#C8231A"/></svg>`,
  proofs: () =>
    `<svg viewBox="0 0 200 200"><rect width="200" height="200" fill="#F3EADB"/><rect x="44" y="38" width="112" height="124" fill="#FFF9EF" stroke="#3B0C08" stroke-width="2.5"/><circle cx="122" cy="126" r="22" fill="none" stroke="#C8231A" stroke-width="3"/></svg>`,
};

export const WORK_SVGS: Record<WorkArtKey, () => string> = {
  personal: () =>
    `<svg viewBox="0 0 200 200" aria-hidden="true"><rect width="200" height="200" fill="#FFF9EF"/><circle cx="100" cy="100" r="76" fill="none" stroke="#E9DCC6" stroke-width="2"/><path d="M48 112c24-26 42-22 52-4 10-18 28-22 52-4" fill="none" stroke="#3B0C08" stroke-width="5" stroke-linecap="round"/><path d="M36 144c42-14 84 12 128-14" fill="none" stroke="#C8231A" stroke-width="4" stroke-linecap="round"/><circle cx="100" cy="58" r="10" fill="#C8231A"/></svg>`,
  gaming: () =>
    `<svg viewBox="0 0 200 200" aria-hidden="true"><rect width="200" height="200" fill="#240805"/><circle cx="100" cy="100" r="74" fill="#3B0C08" stroke="#C8231A" stroke-width="3"/><path d="M68 82v36M50 100h36" stroke="#F3EADB" stroke-width="7" stroke-linecap="round"/><circle cx="132" cy="88" r="7.5" fill="#C8231A"/><circle cx="148" cy="104" r="7.5" fill="#F3EADB"/><circle cx="132" cy="120" r="7.5" fill="#E9DCC6"/></svg>`,
  retail: () =>
    `<svg viewBox="0 0 200 200" aria-hidden="true"><rect width="200" height="200" fill="#F3EADB"/><path d="M48 136h104l10-58-34 24-28-36-28 36-34-24z" fill="#3B0C08" stroke="#C8231A" stroke-width="4" stroke-linejoin="round"/><rect x="52" y="144" width="96" height="14" rx="4" fill="#C8231A"/><circle cx="100" cy="54" r="7" fill="#C8231A"/></svg>`,
  hospitality: () =>
    `<svg viewBox="0 0 200 200" aria-hidden="true"><rect width="200" height="200" fill="#E9DCC6"/><path d="M44 106 100 56l56 50" fill="none" stroke="#C8231A" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M62 102v50h76v-50" fill="#FFF9EF" stroke="#3B0C08" stroke-width="4" stroke-linejoin="round"/><path d="M90 152v-28a10 10 0 0 1 20 0v28" fill="#C8231A"/><circle cx="142" cy="56" r="6" fill="#3B0C08"/></svg>`,
  digital: () =>
    `<svg viewBox="0 0 200 200" aria-hidden="true"><rect width="200" height="200" fill="#3B0C08"/><rect x="54" y="54" width="92" height="92" rx="14" fill="#FFF9EF" stroke="#C8231A" stroke-width="5"/><path d="M84 86 68 100l16 14M116 86l16 14-16 14M105 80l-10 40" fill="none" stroke="#3B0C08" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  markets: () =>
    `<svg viewBox="0 0 200 200" aria-hidden="true"><rect width="200" height="200" fill="#FFF9EF"/><path d="M40 144h120" stroke="#3B0C08" stroke-width="4" stroke-linecap="round"/><rect x="56" y="102" width="12" height="30" rx="2" fill="#3B0C08"/><rect x="86" y="84" width="12" height="48" rx="2" fill="#C8231A"/><rect x="116" y="92" width="12" height="40" rx="2" fill="#3B0C08"/><rect x="144" y="64" width="12" height="68" rx="2" fill="#C8231A"/><path d="M46 116 88 76l28 16 36-36" fill="none" stroke="#C8231A" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
};

export const photoURL = (k: StoryArtKey) => STORY_IMAGES[k].src;
export const photoAlt = (k: StoryArtKey) => STORY_IMAGES[k].alt;

export const storyArtHTML = (k: StoryArtKey, showGlow = true) => {
  const i = nid();
  const { src, alt } = STORY_IMAGES[k];
  return `<span class="ph"><img src="${src}" alt="${alt.replace(/"/g, '&quot;')}" referrerpolicy="no-referrer" decoding="async" data-k="${k}"></span>${
    showGlow
      ? `<svg class="ph__steam" viewBox="0 0 200 200" aria-hidden="true"><defs><filter id="${i}b" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.6"/></filter></defs><g class="stm" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" filter="url(#${i}b)"><path d="M70 70c-7-8 7-14 0-22s7-14 0-22"/><path d="M110 70c-7-8 7-14 0-22s7-14 0-22" style="animation-delay:-0.9s"/></g></svg>`
      : ''
  }`;
};

export const WORK_IMAGE_MAP: Record<WorkArtKey, { src: string; alt: string; pos: string }> = {
  personal: {
    src: '/assets/aistudio/Hey__I_Am_Albatross_d49a1663.png',
    alt: 'Hey, I Am Albatross — Personal Archive',
    pos: 'center 25%',
  },
  gaming: {
    src: '/assets/aistudio/InvincibleAvinash_fd0905ab.jpeg',
    alt: 'Invincible Avinash',
    pos: '50% 44%',
  },
  retail: {
    src: '/assets/aistudio/Northern_Kings_Viking_Still_Life_51b9a4cb.png',
    alt: 'Northern Kings',
    pos: 'center center',
  },
  hospitality: {
    src: '/assets/aistudio/farmhouse_df738b14.jpeg',
    alt: 'Farmhouse Experiences',
    pos: '50% 42%',
  },
  digital: {
    src: '/assets/aistudio/Marble_Developer_with_Glowing_Laptop_1d8f4328.png',
    alt: 'Digital Lab',
    pos: '50% 34%',
  },
  markets: {
    src: '/assets/aistudio/trading__81ff62f5.png',
    alt: 'Markets & Trading',
    pos: '50% 38%',
  },
};

export const workArtHTML = (k: WorkArtKey, showGlow = true) => {
  const i = nid();
  const img = WORK_IMAGE_MAP[k];
  const inner = img
    ? `<img src="${img.src}" alt="${img.alt.replace(/"/g, '&quot;')}" decoding="async" style="object-position:${img.pos};">`
    : WORK_SVGS[k]();
  return `<span class="ph">${inner}</span>${
    showGlow
      ? `<svg class="ph__steam" viewBox="0 0 200 200" aria-hidden="true"><defs><filter id="${i}b" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.6"/></filter></defs><g class="stm" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" filter="url(#${i}b)"><path d="M70 70c-7-8 7-14 0-22s7-14 0-22"/><path d="M110 70c-7-8 7-14 0-22s7-14 0-22" style="animation-delay:-0.9s"/></g></svg>`
      : ''
  }`;
};
