import type { WorkArtKey } from './portfolioData.ts';

export type WorkDetailSlug =
  | 'personal-archive'
  | 'invincible-avinash'
  | 'northern-kings'
  | 'farmhouse-experiences'
  | 'digital-lab'
  | 'markets-trading';

export interface EditableSocialLink {
  id: string;
  platform: 'Instagram' | 'YouTube' | 'Facebook';
  profileName: string;
  handle: string;
  description: string;
  ctaLabel: string;
  /** Editable URL configuration — replace placeholder root URLs with direct handle URLs anytime. */
  url: string;
}

/**
 * Centralized editable social URL configuration.
 * Reuses verified base social URLs already present in PROFILE.socials where direct handles
 * were not yet configured in code, making every link simple to update in one place.
 */
export const WORK_SOCIAL_CONFIG = {
  personalArchive: [
    {
      id: 'personal-instagram',
      platform: 'Instagram' as const,
      profileName: 'Avinash Pandit',
      handle: '@im.avish',
      description:
        'Everyday photography, travel moments across Jammu, late-night builds, and visual stories captured on the move.',
      ctaLabel: 'Follow @im.avish',
      url: 'https://www.instagram.com/im.avish/',
    },
    {
      id: 'personal-youtube',
      platform: 'YouTube' as const,
      profileName: 'Avinash Pandit',
      handle: '@imavinashpandit',
      description:
        'Personal visual journals, behind-the-scenes stories, software experiments, and ideas shared outside the workspace.',
      ctaLabel: 'Visit @imavinashpandit',
      url: 'https://www.youtube.com/@imavinashpandit',
    },
    {
      id: 'history-youtube',
      platform: 'YouTube' as const,
      profileName: 'Echoes of Empire',
      handle: '@echoesofempire-avi',
      description:
        'Documentaries, deep historical narratives, and cinematic storytelling essays crafted from Jammu.',
      ctaLabel: 'Visit @echoesofempire-avi',
      url: 'https://www.youtube.com/@echoesofempire-avi',
    },
  ] satisfies EditableSocialLink[],

  invincibleAvinash: [
    {
      id: 'gaming-youtube',
      platform: 'YouTube' as const,
      profileName: 'Invincible Avinash',
      handle: '@InvincibleAvinash',
      description:
        'Full gameplay sessions, tactical clutches, open-world runs, experiments, and unfiltered gaming entertainment.',
      ctaLabel: 'Subscribe @InvincibleAvinash',
      url: 'https://www.youtube.com/@InvincibleAvinash',
    },
    {
      id: 'gaming-instagram',
      platform: 'Instagram' as const,
      profileName: 'Invincible Avinash',
      handle: '@invincibleavinash',
      description:
        'Short-form highlights, fast reactions, memorable multiplayer clips, and daily moments from the gaming setup.',
      ctaLabel: 'Follow @invincibleavinash',
      url: 'https://www.instagram.com/invincibleavinash/',
    },
  ] satisfies EditableSocialLink[],

  northernKingsStoreUrl: 'https://www.northernkings.in',
};

export interface WorkDetailBase {
  slug: WorkDetailSlug;
  pieceId: string;
  num: string;
  artKey: WorkArtKey;
  categoryLabel: string;
  pageTitle: string;
  metaDescription: string;
  heroTitle: string;
  heroItalic: string;
  heroSubtitle: string;
  heroIntro: string;
  heroImage: string;
  heroImageAlt: string;
  heroImagePos?: string;
  heroImageAspect?: string;
  heroImageContain?: boolean;
  heroImageBg?: string;
  heroGallery?: { src: string; alt: string; label: string }[];
}

export const WORK_DETAIL_CHAPTERS: WorkDetailBase[] = [
  {
    slug: 'personal-archive',
    pieceId: 'personal-archive',
    num: '01',
    artKey: 'personal',
    categoryLabel: 'PERSONAL / LIFESTYLE',
    pageTitle: 'Personal Archive',
    metaDescription:
      'Personal Archive by Avinash Pandit (Albatross) — interests, creative journey, technology, travel, and social universe @im.avish.',
    heroTitle: 'Personal',
    heroItalic: 'Archive',
    heroSubtitle: 'Avinash Pandit · Online as Albatross',
    heroIntro:
      'Life beyond project scopes: technology, curiosity, entrepreneurship, travel across Jammu & Kashmir, photography, and the everyday fragments shared online.',
    heroImage: '/assets/aistudio/Hey__I_Am_Albatross_d49a1663.png',
    heroImageAlt: 'Hey, I Am Albatross — Personal Archive portrait of Avinash Pandit',
    heroImagePos: 'center center',
    heroImageAspect: '16 / 9',
    heroImageContain: true,
    heroImageBg: '#ECEBE7',
  },
  {
    slug: 'invincible-avinash',
    pieceId: 'invincible-avinash',
    num: '02',
    artKey: 'gaming',
    categoryLabel: 'GAMING / ENTERTAINMENT',
    pageTitle: 'Invincible Avinash',
    metaDescription:
      'Invincible Avinash — Avinash Pandit’s dedicated gaming universe for gameplay, challenges, tactical runs, and entertainment.',
    heroTitle: 'Invincible',
    heroItalic: 'Avinash',
    heroSubtitle: 'Gaming and Entertainment',
    heroIntro:
      'A dedicated gaming identity kept separate from my personal archive — built around competitive focus, tactical instincts, experiments, and unscripted entertainment.',
    heroImage: '/assets/aistudio/InvincibleAvinash_fd0905ab.jpeg',
    heroImageAlt: 'Invincible Avinash gaming artwork and emblem',
    heroImagePos: 'center center',
    heroImageAspect: '4 / 3',
    heroImageContain: true,
    heroImageBg: '#050505',
  },
  {
    slug: 'northern-kings',
    pieceId: 'northern-kings',
    num: '03',
    artKey: 'retail',
    categoryLabel: 'E-COMMERCE / RETAIL',
    pageTitle: 'Northern Kings',
    metaDescription:
      'Northern Kings (northernkings.in) — Two distinct worlds crafted with character: 01. The Urban Code (Lifestyle & Everyday) and 02. The Wild Frontier (Outdoor & Adventure).',
    heroTitle: 'Northern',
    heroItalic: 'Kings',
    heroSubtitle: 'Two curated worlds. Built for everyday character and untamed terrain.',
    heroIntro:
      'An independent lifestyle and outdoor essentials house spanning two flagship collections — refined leather goods, handcrafted wooden drinkware, and expedition gear ready for the open trail.',
    heroImage: '/assets/aistudio/urban1_d86e48c8.jpg',
    heroImageAlt: 'Northern Kings — leather jacket, carved wooden mugs, winter scarf, and brass field instruments',
    heroImagePos: 'center center',
    heroImageAspect: '16 / 10',
    heroImageContain: false,
    heroImageBg: '#140C08',
    heroGallery: [
      {
        src: '/assets/aistudio/urban1_d86e48c8.jpg',
        alt: 'Northern Kings — leather jacket, carved wooden mugs, winter scarf, and brass field instruments',
        label: '01 · The Urban Code',
      },
      {
        src: '/assets/aistudio/urban_31f6fff1.jpg',
        alt: 'The Urban Code — full-grain black moto leather jacket on cognac armchair',
        label: '01 · Leather Outerwear',
      },
      {
        src: '/assets/aistudio/wild1_82a09a65.jpg',
        alt: 'The Urban Code — handcrafted wooden mugs for tea, coffee, beer and wine',
        label: '01 · Wooden Drinkware',
      },
      {
        src: '/assets/aistudio/urban4_4a933294.jpg',
        alt: 'The Urban Code — eyewear frames, leather gloves, scarf, and knit winter beanie',
        label: '01 · Winter & Accessories',
      },
      {
        src: '/assets/aistudio/wild_3c5e38c4.jpg',
        alt: 'The Wild Frontier — expedition tent, campfire, storm lantern, and alpine ridge',
        label: '02 · The Wild Frontier',
      },
      {
        src: '/assets/aistudio/wild3_046f110c.jpg',
        alt: 'The Wild Frontier — matte olive outdoor helmets, tinted goggles, and grip gloves',
        label: '02 · Protective Gear',
      },
      {
        src: '/assets/aistudio/wild4_c9099a40.jpg',
        alt: 'The Wild Frontier — glowing camp lantern, utility knives, and leather sheaths',
        label: '02 · Field Utility',
      },
      {
        src: '/assets/aistudio/wild2_de2a49c6.jpg',
        alt: 'The Wild Frontier — pinewood dome tent, hiking pack, and expedition bedroll',
        label: '02 · Camp Shelter',
      },
    ],
  },
  {
    slug: 'farmhouse-experiences',
    pieceId: 'farmhouse-experiences',
    num: '04',
    artKey: 'hospitality',
    categoryLabel: 'REAL ESTATE / HOSPITALITY',
    pageTitle: 'Farmhouse Experiences',
    metaDescription:
      'Farmhouse Experiences in Jammu — two private farmhouses curated for celebrations, intimate parties, peaceful stays, and outdoor gatherings.',
    heroTitle: 'Farmhouse',
    heroItalic: 'Experiences',
    heroSubtitle: 'Discover peaceful escapes and memorable gatherings.',
    heroIntro:
      'Two farmhouses in Jammu shaped around quiet green surroundings, open air, intimate celebrations, family gatherings, and unhurried overnight stays.',
    heroImage: '/assets/aistudio/farmhouse_df738b14.jpeg',
    heroImageAlt: 'Stone farmhouse overlooking a tranquil green lawn and pond',
    heroImagePos: '50% 44%',
    heroImageAspect: '4 / 3',
    heroImageContain: false,
    heroImageBg: '#2A2B18',
  },
  {
    slug: 'digital-lab',
    pieceId: 'digital-lab',
    num: '05',
    artKey: 'digital',
    categoryLabel: 'DEVELOPMENT / ARTIFICIAL INTELLIGENCE',
    pageTitle: 'Digital Lab',
    metaDescription:
      'Digital Lab by Avinash Pandit — AI systems, autonomous workflows, SaaS applications, websites, and independent creative technology experiments.',
    heroTitle: 'Digital',
    heroItalic: 'Lab',
    heroSubtitle: 'Where technology meets imagination. Build. Automate. Experiment.',
    heroIntro:
      'My workshop for websites, SaaS concepts, artificial intelligence research, workflow automation, and creative software built by testing real ideas.',
    heroImage: '/assets/aistudio/Marble_Developer_with_Glowing_Laptop_1d8f4328.png',
    heroImageAlt: 'Classical marble sculptor working with a glowing laptop in Digital Lab',
    heroImagePos: 'center center',
    heroImageAspect: '4 / 3',
    heroImageContain: true,
    heroImageBg: '#FFFFFF',
  },
  {
    slug: 'markets-trading',
    pieceId: 'markets-trading',
    num: '06',
    artKey: 'markets',
    categoryLabel: 'FINANCIAL MARKETS / TRADING',
    pageTitle: 'Markets & Trading',
    metaDescription:
      'Markets & Trading — personal market research, price action studies, trading psychology, and educational observations across equities, commodities, and crypto.',
    heroTitle: 'Markets &',
    heroItalic: 'Trading',
    heroSubtitle: 'Exploring markets through research and continuous learning.',
    heroIntro:
      'An ongoing personal study log covering Indian stock markets, global indices, metals, commodities, and digital assets through observation and risk discipline.',
    heroImage: '/assets/aistudio/trading__81ff62f5.png',
    heroImageAlt: 'Candlestick chart illustration depicting market cycles and trader psychology',
    heroImagePos: 'center center',
    heroImageAspect: '4 / 3',
    heroImageContain: true,
    heroImageBg: '#171C23',
  },
];

export const PERSONAL_ARCHIVE_ABOUT = [
  {
    num: '01',
    heading: 'My background',
    body: 'A 25-year-old Software Developer & Data Scientist based in Machine Domana, Jammu, J&K (181206), working across software systems, AI workflows, writing, and independent online ventures.',
  },
  {
    num: '02',
    heading: 'My interests',
    body: 'My curiosity moves freely across technology, artificial intelligence, visual storytelling, photography, e-commerce design, competitive gaming, hospitality spaces, and global financial markets.',
  },
  {
    num: '03',
    heading: 'My creative journey',
    body: 'What began with following curiosity and refused-to-drop ideas grew into distinct creative lanes — known online as Albatross on personal writing and builds, @im.avish across visual feeds, and Invincible Avinash inside gaming.',
  },
  {
    num: '04',
    heading: 'My experiences',
    body: 'Building independent storefronts, hosting farmhouse gatherings in Jammu, designing interactive web publications, and testing software prototypes hands-on taught me how craft and real-world execution depend on one another.',
  },
  {
    num: '05',
    heading: 'Exploring & building now',
    body: 'Currently focused on making technology feel genuinely human — developing AI workflow experiments inside Digital Lab, shaping Northern Kings essentials, refining hospitality experiences, and publishing essays under The Journal.',
  },
];

export const PERSONAL_INTERESTS = [
  {
    num: '01',
    title: 'Technology and AI',
    desc: 'Studying artificial intelligence, autonomous workflows, local experimentation, and web systems that turn late-night questions into working interactive tools.',
  },
  {
    num: '02',
    title: 'Photography and visual storytelling',
    desc: 'Framing light, atmosphere, landscapes across Jammu, and candid moments with the same attention to detail I bring to editorial layout.',
  },
  {
    num: '03',
    title: 'Gaming',
    desc: 'Stepping into competitive tactical matches, multiplayer sessions, and open-world adventures through my dedicated Invincible Avinash channel.',
  },
  {
    num: '04',
    title: 'Entrepreneurship',
    desc: 'Building independent ventures from scratch — learning brand identity, customer experience, hospitality hosting, and online retail firsthand.',
  },
  {
    num: '05',
    title: 'Travel and experiences',
    desc: 'Finding clarity away from screens along cedar trails, river valleys, early drives, and quiet architecture worth noticing slowly.',
  },
  {
    num: '06',
    title: 'Creative experimentation',
    desc: 'Blending serif typography, shaders, 3D craft, and storytelling in ways that resist generic templates and predictable design habits.',
  },
];

export const GAMING_UNIVERSE_PILLARS = [
  {
    num: '01',
    title: 'Gameplay',
    desc: 'Unfiltered sessions driven by instinct, mechanical sharpening, map awareness, and high-tempo decision-making.',
  },
  {
    num: '02',
    title: 'Epic gaming moments',
    desc: 'Clutch rounds, razor-thin escapes, unexpected reversals, and standout sequences captured live as they unfold.',
  },
  {
    num: '03',
    title: 'Experiments',
    desc: 'Testing unconventional loadouts, off-meta tactics, sensitivity tweaks, and fresh ways to approach familiar arenas.',
  },
  {
    num: '04',
    title: 'Challenges',
    desc: 'High-pressure self-imposed rules, solo-queue gauntlets, and skill runs where every movement counts.',
  },
  {
    num: '05',
    title: 'Entertainment',
    desc: 'Humour, spontaneous reactions, and relaxed energy with friends and viewers when the script goes sideways.',
  },
  {
    num: '06',
    title: 'Gaming adventures',
    desc: 'Long story arcs and expansive sandboxes explored with curiosity — separate from my everyday personal archive.',
  },
];

export const GAMING_SHOWCASE_CATEGORIES = [
  {
    num: '01',
    title: 'Action and tactical games',
    desc: 'Close-quarters positioning, disciplined utility use, crosshair control, and split-second reads under pressure.',
    visualTag: 'TACTICAL FOCUS',
  },
  {
    num: '02',
    title: 'Battle royale',
    desc: 'Dynamic drop zones, resource timing, zone rotations, and late-circle survival against unpredictable squads.',
    visualTag: 'SURVIVAL & ROTATION',
  },
  {
    num: '03',
    title: 'Open-world adventures',
    desc: 'Exploring vast interactive worlds at an unhurried pace, soaking in atmosphere, lore, and environmental detail.',
    visualTag: 'WORLD EXPLORATION',
  },
  {
    num: '04',
    title: 'Multiplayer gaming',
    desc: 'Team synergy, callouts, chaotic lobbies, and competitive sessions built around shared adrenaline.',
    visualTag: 'CO-OP & SQUADS',
  },
  {
    num: '05',
    title: 'Gaming highlights',
    desc: 'Tightly edited moments isolating standout flicks, funny comms, and unpredictable finishes across platforms.',
    visualTag: 'SHORT-FORM CUTS',
  },
];

export interface NorthernKingsProductItem {
  id: string;
  num: string;
  name: string;
  note: string;
  galleryIndex: number;
}

export interface NorthernKingsGalleryFrame {
  id: string;
  src: string;
  alt: string;
  caption: string;
  tag: string;
}

export interface NorthernKingsCollection {
  id: 'urban-code' | 'wild-frontier';
  num: string;
  title: string;
  subtitle: string;
  description: string;
  craftNote: string;
  coverImage: string;
  coverAlt: string;
  products: NorthernKingsProductItem[];
  gallery: NorthernKingsGalleryFrame[];
}

export const NORTHERN_KINGS_COLLECTIONS: readonly NorthernKingsCollection[] = [
  {
    id: 'urban-code',
    num: '01',
    title: 'THE URBAN CODE',
    subtitle: 'Lifestyle & Everyday',
    description:
      "Built for those who carry their own identity. Explore premium leather jackets, handcrafted wooden drinkware for tea, coffee, beer and wine, and distinctive everyday essentials designed for comfort, character and timeless style.",
    craftNote: 'Full-grain hides · Turned hardwood · Fireside & desk staples',
    coverImage: '/assets/aistudio/urban1_d86e48c8.jpg',
    coverAlt: 'The Urban Code — black leather jacket, carved timber drinkware, wool scarf, and brass dials',
    products: [
      {
        id: 'uc-leather-jackets',
        num: '01',
        name: 'Leather jackets',
        note: 'Structured moto & heritage silhouettes in deep matte hides.',
        galleryIndex: 1,
      },
      {
        id: 'uc-wooden-mugs',
        num: '02',
        name: 'Wooden tea & coffee mugs',
        note: 'Hand-turned solid hardwood vessels finished for daily morning rituals.',
        galleryIndex: 2,
      },
      {
        id: 'uc-beer-wine-mugs',
        num: '03',
        name: 'Beer & wine mugs',
        note: 'Fluted wooden tankards & brass-accented cellar drinkware with natural grain.',
        galleryIndex: 0,
      },
      {
        id: 'uc-lifestyle-accessories',
        num: '04',
        name: 'Lifestyle accessories',
        note: 'Prescription frames, sunglasses, stitched leather belts & small carry goods.',
        galleryIndex: 3,
      },
      {
        id: 'uc-mens-winter-wear',
        num: '05',
        name: "Men's winter wear",
        note: 'Ribbed knit beanies, brushed wool scarves & lined riding gloves.',
        galleryIndex: 4,
      },
    ],
    gallery: [
      {
        id: 'uc-img-hearth',
        src: '/assets/aistudio/urban1_d86e48c8.jpg',
        alt: 'Black leather jacket, wooden tankards, woven scarf, and brass compasses beside fireplace',
        caption: 'Hearthside Study — Leather outerwear, brass-hoop drinkware & wool layering',
        tag: 'FLAGSHIP LOOK',
      },
      {
        id: 'uc-img-moto',
        src: '/assets/aistudio/urban_31f6fff1.jpg',
        alt: 'Premium black leather moto jacket draped over stitched cognac armchair',
        caption: 'Full-Grain Moto Jacket — Brass snap lapels & tailored urban cut',
        tag: 'OUTERWEAR',
      },
      {
        id: 'uc-img-mugs',
        src: '/assets/aistudio/wild1_82a09a65.jpg',
        alt: 'Handcrafted collection of turned wooden mugs for tea, coffee, beer, and wine',
        caption: 'Carved Timber Vessels — Five-profile tea, coffee, beer & wine collection',
        tag: 'DRINKWARE',
      },
      {
        id: 'uc-img-accessories',
        src: '/assets/aistudio/urban4_4a933294.jpg',
        alt: 'Classic optical frames, cognac leather gloves, belt, grey wool scarf, and knit beanie',
        caption: 'Daily Carry & Winter Accents — Eyewear, gloves, knit beanie & woven scarf',
        tag: 'ESSENTIALS',
      },
      {
        id: 'uc-img-evening',
        src: '/assets/aistudio/urban3_d8de6a68.jpg',
        alt: 'Structured black leather jacket paired with warm timber coffee mugs on tabletop',
        caption: 'After-Hours Edit — Crisp outerwear meets warm hand-carved table vessels',
        tag: 'WINTER EDIT',
      },
    ],
  },
  {
    id: 'wild-frontier',
    num: '02',
    title: 'THE WILD FRONTIER',
    subtitle: 'Outdoor & Adventure',
    description:
      'Beyond the ordinary lies the unknown. Discover outdoor essentials and adventure-ready equipment built for exploration, durability and the spirit of the wild.',
    craftNote: 'Field-tested hardware · High-altitude camp · Built for distance',
    coverImage: '/assets/aistudio/wild_3c5e38c4.jpg',
    coverAlt: 'The Wild Frontier — expedition tent, campfire, storm lantern, and mountain ridge at dusk',
    products: [
      {
        id: 'wf-camping-tents',
        num: '01',
        name: 'Camping tents',
        note: 'All-weather olive shelters engineered for wind stability & compact pack weight.',
        galleryIndex: 1,
      },
      {
        id: 'wf-helmets',
        num: '02',
        name: 'Outdoor helmets and protective gear',
        note: 'Matte tactical helmets, anti-glare goggles & reinforced trail gloves.',
        galleryIndex: 2,
      },
      {
        id: 'wf-lighters',
        num: '03',
        name: 'Camping lighters',
        note: 'Wind-shielded ignition & brass field lanterns for dusk camps.',
        galleryIndex: 0,
      },
      {
        id: 'wf-knives',
        num: '04',
        name: 'Outdoor knives and utility tools',
        note: 'Full-tang drop-point blades, pocket folders & stitched leather sheaths.',
        galleryIndex: 3,
      },
      {
        id: 'wf-hiking-gear',
        num: '05',
        name: 'Hiking and camping equipment',
        note: 'Multi-day expedition packs, insulated bedrolls & dry storage pouches.',
        galleryIndex: 1,
      },
      {
        id: 'wf-survival',
        num: '06',
        name: 'Survival and travel essentials',
        note: 'Stormproof lamps, modular carry cases & field utility kits for remote routes.',
        galleryIndex: 3,
      },
    ],
    gallery: [
      {
        id: 'wf-img-dusk',
        src: '/assets/aistudio/wild_3c5e38c4.jpg',
        alt: 'Olive ridge tent, hiking pack, helmet, campfire, and lantern below misty mountain peaks',
        caption: 'Alpine Dusk Camp — Shelter, firelight, pack & storm lantern at timberline',
        tag: 'EXPEDITION BASE',
      },
      {
        id: 'wf-img-tent',
        src: '/assets/aistudio/wild2_de2a49c6.jpg',
        alt: 'Olive pinewood dome camping tent with expedition pack and rolled sleeping mat',
        caption: 'Pinewood Pitch — Two-person dome tent, long-haul pack & insulated roll',
        tag: 'CAMP SHELTER',
      },
      {
        id: 'wf-img-helmet',
        src: '/assets/aistudio/wild3_046f110c.jpg',
        alt: 'Matte olive outdoor protective helmets paired with amber goggles and reinforced gloves',
        caption: 'Ridge Protection — Vented shell helmets, tinted goggles & grip gloves',
        tag: 'PROTECTIVE GEAR',
      },
      {
        id: 'wf-img-lantern',
        src: '/assets/aistudio/wild4_c9099a40.jpg',
        alt: 'Warm glowing black storm lantern alongside outdoor knives, leather sheath, and pouches',
        caption: 'Nightwatch Kit — Storm lantern, fixed & folding blades & waxed pouches',
        tag: 'UTILITY & LIGHT',
      },
    ],
  },
] as const;

export const NORTHERN_KINGS_PILLARS = [
  'The Urban Code · Leather, Timber & Daily Identity',
  'The Wild Frontier · Camp, Utility & Trail Hardware',
  'Handcrafted wooden drinkware for tea, coffee, beer & wine',
  'Field-ready lanterns, knives, helmets & shelters',
  'Timeless northern character built to outlast trends',
];

export const NORTHERN_KINGS_3D_CATALOG = [
  { kind: 'woodenMug', label: 'Turned Timber Mug', collection: 'The Urban Code' },
  { kind: 'sunglasses', label: 'Heritage Eyewear', collection: 'The Urban Code' },
  { kind: 'lantern', label: 'Frontier Storm Lamp', collection: 'The Wild Frontier' },
  { kind: 'helmet', label: 'Trail Helmet & Goggles', collection: 'The Wild Frontier' },
  { kind: 'utilityKnife', label: 'Field Utility Knife', collection: 'The Wild Frontier' },
] as const;

export function getNorthernKingsCollections(): readonly NorthernKingsCollection[] {
  return NORTHERN_KINGS_COLLECTIONS;
}

export const FARMHOUSE_EXPERIENCES_LIST = [
  {
    num: '01',
    title: 'Private celebrations',
    desc: 'Milestone birthdays, intimate evenings, and curated gatherings where guests have the whole green setting to themselves.',
  },
  {
    num: '02',
    title: 'Family gatherings',
    desc: 'Spacious open lawns and calm common areas designed for unhurried meals, conversation, and multigenerational time together.',
  },
  {
    num: '03',
    title: 'Peaceful stays',
    desc: 'Quiet overnight escapes away from city traffic, trading bright concrete streets for dusk reflections and fresh morning air.',
  },
  {
    num: '04',
    title: 'Outdoor experiences',
    desc: 'Evening breezes beside open water, golden-hour lawns, and quiet natural backdrops ideal for slowing the tempo down.',
  },
  {
    num: '05',
    title: 'Special occasions',
    desc: 'Tailored settings for memorable private weekends and close-circle get-togethers hosted personally in Jammu.',
  },
];

export const FARMHOUSE_PROPERTIES = [
  {
    num: 'PROPERTY 01',
    name: 'Farmhouse I — Lakeside & Lawn Retreat',
    location: 'Jammu, Jammu & Kashmir',
    image: '/assets/aistudio/farmhouse_df738b14.jpeg',
    imageAlt: 'Stone farmhouse beside a tranquil green lawn and water edge',
    summary:
      'Framed by stone architecture, wide open green lawns, and calm water views — ideal for sunset gatherings, intimate evening celebrations, and relaxed overnight stays.',
    focusPoints: ['Open green lawn setting', 'Private gatherings & celebrations', 'Peaceful overnight retreat in Jammu'],
  },
  {
    num: 'PROPERTY 02',
    name: 'Farmhouse II — Woodland & Dusk Escape',
    location: 'Jammu, Jammu & Kashmir',
    image: '/src/assets/images/cedar_trail_1798102403608.jpg',
    imageAlt: 'Sunlit trees and peaceful wooded landscape representing calm farmhouse surroundings',
    summary:
      'Designed around quiet natural privacy, warm outdoor ambiance, and unhurried weekend getaways with family and close friends away from urban noise.',
    focusPoints: ['Calm green surroundings', 'Family getaways & private events', 'Memorable weekend hosting in Jammu'],
  },
];

export const DIGITAL_LAB_PILLARS = [
  'Artificial intelligence',
  'Autonomous AI agents',
  'Workflow automation',
  'Websites and SaaS applications',
  'Digital products',
  'Creative AI systems',
];

export const DIGITAL_LAB_STACK = [
  { group: 'Web & Interactive Front-End', items: ['TypeScript', 'React', 'Vite', 'Tailwind CSS', 'Motion', 'Three.js / Custom GLSL Shaders'] },
  { group: 'AI & Automation Workflows', items: ['AI Agents & Tool Use', 'Prompt & Visual Pipelines', 'Workflow Automation Systems', 'Local & Cloud Model Exploration'] },
  { group: 'Product & Brand Engineering', items: ['SaaS Product Prototyping', 'Editorial Design Systems', 'E-Commerce Storefront Direction', 'Performance Tuning'] },
];

export const MARKETS_STUDY_PILLARS = [
  {
    num: '01',
    title: 'Financial market research',
    desc: 'Following macroeconomic context, sector narratives, and liquidity shifts across Indian equities, global indices, metals, oil, and cryptocurrency markets.',
  },
  {
    num: '02',
    title: 'Stock market learning',
    desc: 'Studying how Indian and international equities digest earnings expectations, institutional flows, and broader structural cycles.',
  },
  {
    num: '03',
    title: 'Trading strategies and observations',
    desc: 'Documenting setups, invalidation zones, and real-time observations to understand what fits calm execution versus emotional reaction.',
  },
  {
    num: '04',
    title: 'Candlestick pattern studies',
    desc: 'Reading price structure candle by candle — focusing on key support/resistance reactions, rejections, momentum, and volume context.',
  },
  {
    num: '05',
    title: 'Market analysis',
    desc: 'Comparing multi-timeframe trends across commodities, metals, indices, and digital assets before drawing any directional thesis.',
  },
  {
    num: '06',
    title: 'Risk management and trading psychology',
    desc: 'Prioritizing position discipline, patience, capital preservation, and emotional steadiness far above chasing predictions.',
  },
];

export function getWorkDetailPath(slug: WorkDetailSlug): string {
  return `/work/${slug}`;
}

export function findWorkDetail(slugOrId: string | null | undefined): WorkDetailBase | null {
  if (!slugOrId) return null;
  const normalized = slugOrId.trim().toLowerCase().replace(/^\/+|\/+$/g, '');
  return (
    WORK_DETAIL_CHAPTERS.find(
      (ch) =>
        ch.slug.toLowerCase() === normalized ||
        ch.pieceId.toLowerCase() === normalized ||
        (normalized === 'markets-and-trading' && ch.slug === 'markets-trading')
    ) || null
  );
}

export function getAdjacentWorkDetails(slug: WorkDetailSlug): {
  prev: WorkDetailBase | null;
  next: WorkDetailBase | null;
} {
  const idx = WORK_DETAIL_CHAPTERS.findIndex((c) => c.slug === slug);
  if (idx === -1) return { prev: null, next: null };
  return {
    prev: idx > 0 ? WORK_DETAIL_CHAPTERS[idx - 1] : null,
    next: idx < WORK_DETAIL_CHAPTERS.length - 1 ? WORK_DETAIL_CHAPTERS[idx + 1] : null,
  };
}
