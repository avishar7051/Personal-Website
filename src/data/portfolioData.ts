export type PageRoute = 'home' | 'work' | 'work-detail' | 'journal' | 'about' | 'contact' | 'legal';

export type StoryArtKey =
  | 'albatross'
  | 'notebook'
  | 'tawi'
  | 'study'
  | 'cedar'
  | 'proofs';

export type WorkArtKey =
  | 'personal'
  | 'gaming'
  | 'retail'
  | 'hospitality'
  | 'digital'
  | 'markets';

export type WorkFilterGroup = 'identity' | 'ventures' | 'systems';

export interface WorkPiece {
  id: string;
  num: string;
  artKey: WorkArtKey;
  title: string;
  categoryLabel: string;
  badge: string;
  filterGroup: WorkFilterGroup;
  desc: string;
  extendedCopy: string;
  listHeading: string;
  listItems: string[];
  ctaLabel: string;
  ctaHref?: string;
  ctaRoute?: PageRoute;
  shortTag: string;
  readTime: string;
  intensity: 1 | 2 | 3 | 4;
}

export interface JournalArticleSection {
  heading: string;
  paragraphs: string[];
}

export interface JournalEntry {
  id: string;
  slug: string;
  num: string;
  artKey: StoryArtKey;
  workArtKey: WorkArtKey;
  title: string;
  shortTitle: string;
  badge?: string;
  desc: string;
  longDesc: string;
  excerpt: string;
  openingParagraph: string;
  sections: JournalArticleSection[];
  dateLabel: string;
  readTime: string;
  ctaLabel: string;
  yearOrTag: string;
  statusMetric: string;
  altText: string;
  externalHref?: string;
  externalLabel?: string;
  intensity: 1 | 2 | 3 | 4;
}

export interface StudioLocation {
  code: string;
  city: string;
  neighborhood: string;
  focus: string;
  rhythm: string;
  cadence: string;
  status: string;
}

export const PROFILE = {
  brand: 'Avinash Pandit',
  brandMark: 'Avinash Pandit.',
  ownerName: 'Avinash Pandit',
  age: 25,
  role: 'Software Developer & Data Scientist',
  oneLiner: 'Software Developer & Data Scientist in Jammu, J&K',
  email: 'avishar7051@gmail.com',
  whatsapp: '7051812348',
  whatsappHref: 'https://wa.me/917051812348',
  phoneHref: 'tel:+917051812348',
  city: 'Jammu',
  pincode: '181206',
  address: 'Machine Domana, Jammu, J&K — 181206',
  availability: 'Open for Q1–Q2 projects',
  tagline: 'Somewhere Between Lost and Free, I Am Albatross',
  colophon: 'Set in Bricolage, Yatra One & Instrument Serif · Machine Domana, Jammu 181206',
  socials: [
    { label: 'Instagram (@im.avish)', href: 'https://www.instagram.com/im.avish/' },
    { label: 'YouTube (@imavinashpandit)', href: 'https://www.youtube.com/@imavinashpandit' },
    { label: 'Gaming IG (@invincibleavinash)', href: 'https://www.instagram.com/invincibleavinash/' },
    { label: 'Gaming YT (@InvincibleAvinash)', href: 'https://www.youtube.com/@InvincibleAvinash' },
    { label: 'History YT (@echoesofempire-avi)', href: 'https://www.youtube.com/@echoesofempire-avi' },
    { label: 'Store (northernkings.in)', href: 'https://www.northernkings.in' },
  ],
} as const;

export const WORK_PIECES: WorkPiece[] = [
  {
    id: 'personal-archive',
    num: '01',
    artKey: 'personal',
    title: 'Personal Archive',
    categoryLabel: 'PERSONAL / LIFESTYLE',
    badge: 'Personal / Lifestyle',
    filterGroup: 'identity',
    desc: 'A collection of moments, experiences, everyday adventures and fragments of my life, shared across the internet.',
    extendedCopy:
      'This section represents my personal identity, lifestyle, interests, experiences and everything I enjoy sharing beyond code and data.',
    listHeading: 'Platforms',
    listItems: [
      'Instagram: @im.avish',
      'YouTube Personal: @imavinashpandit',
      'YouTube History: @echoesofempire-avi',
    ],
    ctaLabel: 'Explore My Personal World',
    ctaRoute: 'about',
    shortTag: 'Lifestyle',
    readTime: '3 min read',
    intensity: 4,
  },
  {
    id: 'invincible-avinash',
    num: '02',
    artKey: 'gaming',
    title: 'Invincible Avinash',
    categoryLabel: 'GAMING / ENTERTAINMENT',
    badge: 'Gaming / Entertainment',
    filterGroup: 'identity',
    desc: 'My gaming universe. Gameplay, epic moments, experiments, entertainment and adventures from the worlds I love playing.',
    extendedCopy:
      'This is my dedicated gaming identity, separate from my personal archive.',
    listHeading: 'Platforms',
    listItems: [
      'YouTube: @InvincibleAvinash',
      'Instagram: @invincibleavinash',
    ],
    ctaLabel: 'Enter The Gaming World',
    ctaRoute: 'contact',
    shortTag: 'Gaming',
    readTime: '3 min read',
    intensity: 3,
  },
  {
    id: 'northern-kings',
    num: '03',
    artKey: 'retail',
    title: 'Northern Kings',
    categoryLabel: 'E-COMMERCE / RETAIL',
    badge: 'E-Commerce / Retail',
    filterGroup: 'ventures',
    desc: "An independent online store built around cool men's essentials, distinctive accessories and products worth owning. From aesthetic wooden mugs to everyday men's accessories, Northern Kings is my journey into building an e-commerce brand.",
    extendedCopy:
      "From aesthetic wooden mugs to everyday men's accessories, Northern Kings is my journey into building an e-commerce brand.",
    listHeading: 'Website',
    listItems: ['https://www.northernkings.in'],
    ctaLabel: 'Visit The Store',
    ctaHref: 'https://www.northernkings.in',
    shortTag: 'Retail',
    readTime: '4 min read',
    intensity: 4,
  },
  {
    id: 'farmhouse-experiences',
    num: '04',
    artKey: 'hospitality',
    title: 'Farmhouse Experiences',
    categoryLabel: 'REAL ESTATE / HOSPITALITY',
    badge: 'Real Estate / Hospitality',
    filterGroup: 'ventures',
    desc: 'Two farmhouses in Jammu, bringing people together for celebrations, private parties, peaceful getaways and memorable overnight stays.',
    extendedCopy:
      'This is my real estate and hospitality venture, focused on offering customers a place to relax, celebrate and create memories.',
    listHeading: 'Services',
    listItems: [
      'Private party bookings.',
      'Night stays.',
      'Celebrations and gatherings.',
      'Farmhouse experiences.',
    ],
    ctaLabel: 'Discover The Farmhouses',
    ctaRoute: 'contact',
    shortTag: 'Hospitality',
    readTime: '4 min read',
    intensity: 3,
  },
  {
    id: 'digital-lab',
    num: '05',
    artKey: 'digital',
    title: 'Digital Lab',
    categoryLabel: 'DEVELOPMENT / ARTIFICIAL INTELLIGENCE',
    badge: 'Development / Artificial Intelligence',
    filterGroup: 'systems',
    desc: 'Where technology meets imagination. I develop websites, build SaaS applications, research artificial intelligence, create automation systems and help brands scale through digital solutions.',
    extendedCopy:
      'My approach is simple: explore an idea, understand the problem and build something useful.',
    listHeading: 'Areas of work',
    listItems: [
      'Website development.',
      'SaaS product development.',
      'AI research and experimentation.',
      'AI automation and intelligent systems.',
      'Digital products and web applications.',
      'Brand growth and digital solutions.',
    ],
    ctaLabel: 'Explore My Digital Work',
    ctaRoute: 'contact',
    shortTag: 'AI & Web',
    readTime: '5 min read',
    intensity: 4,
  },
  {
    id: 'markets-and-trading',
    num: '06',
    artKey: 'markets',
    title: 'Markets & Trading',
    categoryLabel: 'FINANCIAL MARKETS / TRADING',
    badge: 'Financial Markets / Trading',
    filterGroup: 'systems',
    desc: 'Exploring global financial markets through independent trading, market research and continuous learning.',
    extendedCopy:
      'This section represents my personal interest in understanding market movements, price behaviour, trading strategies and global financial ecosystems.',
    listHeading: 'Markets I follow',
    listItems: [
      'Indian stock markets.',
      'International markets.',
      'Precious and industrial metals.',
      'Oil and commodities.',
      'Cryptocurrency markets.',
    ],
    ctaLabel: 'Explore My Market Journey',
    ctaRoute: 'contact',
    shortTag: 'Markets',
    readTime: '4 min read',
    intensity: 2,
  },
];

export const JOURNAL_STORIES: JournalEntry[] = [
  {
    id: 'journal-personal-archive',
    slug: 'beyond-the-ordinary',
    num: '01',
    artKey: 'albatross',
    workArtKey: 'personal',
    title: 'Beyond the Ordinary',
    shortTitle: 'Personal Archive',
    badge: 'Personal / Lifestyle',
    desc: "Life isn't just what happens behind a screen. A collection of personal experiences, everyday adventures, ambitions, quiet moments and the things that make the journey worthwhile.",
    longDesc:
      'This is a personal archive of experiences, everyday discoveries, ambitions and moments that deserve to be remembered. Beyond projects, technology and the digital world, there is an entire life worth exploring.',
    excerpt:
      'Life is happening outside the screen too. Sometimes the best stories are the ones we never planned to write.',
    openingParagraph:
      "Most of our days online get reduced to outputs—links, bios, and finished work. Yet the moments that actually shape how I think happen away from a keyboard: early drives through Jammu, unplanned conversations, and small everyday discoveries that never fit neatly into a portfolio grid.",
    sections: [
      {
        heading: 'Following Curiosity Without a Script',
        paragraphs: [
          "I didn't start with a fixed blueprint. Keeping a personal archive under @im.avish on Instagram alongside my personal YouTube (@imavinashpandit) is my way of documenting life honestly while it unfolds—capturing everyday adventures, perspectives, and ambitions while they are still raw.",
          'Some days are loud and experimental; other days are quiet and observational. Giving both room to exist keeps creative work grounded in real life rather than trapped inside abstract screens.',
        ],
      },
      {
        heading: 'Moments Worth Remembering',
        paragraphs: [
          'Personal growth rarely arrives as a single headline milestone. More often it shows up in the habits you keep, the questions you refuse to drop, and the willingness to step outside predictable routines.',
          'Beyond the Ordinary exists to remind me—and anyone reading along—that the person behind the projects matters just as much as the work itself.',
        ],
      },
    ],
    dateLabel: 'PERSONAL / LIFESTYLE',
    readTime: '4 MIN READ',
    ctaLabel: 'EXPLORE THE STORY →',
    yearOrTag: 'Lifestyle',
    statusMetric: 'EXPLORE THE STORY',
    altText: 'Hey, I Am Albatross — Personal Archive',
    intensity: 4,
  },
  {
    id: 'journal-invincible-avinash',
    slug: 'respawn-and-repeat',
    num: '02',
    artKey: 'tawi',
    workArtKey: 'gaming',
    title: 'Respawn & Repeat',
    shortTitle: 'Invincible Avinash',
    badge: 'Gaming / Entertainment',
    desc: 'Some adventures happen in the real world. Others begin with a controller in hand. Exploring gaming worlds, chasing challenges and experiencing the unexpected.',
    longDesc:
      'Invincible Avinash is my dedicated gaming identity—separate from my personal archive—built around immersive worlds, tough challenges, and spontaneous entertainment.',
    excerpt:
      'Some adventures happen in the real world. Others begin with a controller in hand.',
    openingParagraph:
      'Every creator needs a corner that exists purely for play, instinct, and adrenaline. For me, that space is Invincible Avinash—a dedicated gaming channel kept completely separate from my everyday lifestyle feed so each world can breathe on its own terms.',
    sections: [
      {
        heading: 'Why Keep a Dedicated Gaming Lane',
        paragraphs: [
          'Gaming has its own pacing, humour, and language. Separating Invincible Avinash across YouTube (@InvincibleAvinash) and Instagram (@invincibleavinash) lets me lean fully into gameplay, cinematic moments, and unscripted challenges without diluting either side of my identity.',
          'It is also where competitive focus meets pure entertainment—turning ordinary sessions into highlights worth rewatching.',
        ],
      },
      {
        heading: 'Inside the Worlds I Love Playing',
        paragraphs: [
          'What draws me to great games is the balance between skill and surprise: learning unfamiliar mechanics, testing unorthodox strategies, and laughing through the unexpected twists when a plan falls apart mid-match.',
          'Whether chasing high-stakes objectives or exploring rich virtual landscapes, the rule stays the same—adapt quickly, enjoy the process, respawn, and go again.',
        ],
      },
    ],
    dateLabel: 'GAMING / ENTERTAINMENT',
    readTime: '5 MIN READ',
    ctaLabel: 'ENTER THE WORLD →',
    yearOrTag: 'Gaming',
    statusMetric: 'ENTER THE WORLD',
    altText: 'Invincible Avinash gaming universe portrait',
    intensity: 3,
  },
  {
    id: 'journal-northern-kings',
    slug: 'the-northern-craft',
    num: '03',
    artKey: 'proofs',
    workArtKey: 'retail',
    title: 'The Northern Craft',
    shortTitle: 'Northern Kings',
    badge: 'E-Commerce / Entrepreneurship',
    desc: 'Every brand begins with an idea. Discover the journey of building Northern Kings, exploring timeless aesthetics, designing products and creating something of my own.',
    longDesc:
      "Northern Kings started with wanting everyday objects—from Viking-inspired wooden mugs to distinctive men's essentials—that carry real character rather than disposable plastic polish.",
    excerpt:
      'Every brand begins with an idea—shaped through material taste, product curation, and building something of your own.',
    openingParagraph:
      'There is a noticeable difference between buying something functional and picking up an object that carries presence. Northern Kings grew out of an appreciation for bold, timeless men’s essentials and rustic craftsmanship—especially aesthetic wooden mugs that look like they belong at a table with stories around it.',
    sections: [
      {
        heading: 'Character Over Generic Templates',
        paragraphs: [
          "So many online stores feel interchangeable—identical product grids selling forgettable goods. With Northern Kings (northernkings.in), I wanted the aesthetic direction to stand out immediately: warm timber tones, Viking-inspired character, and everyday accessories meant to feel intentional.",
          'Shaping a storefront firsthand teaches you how every detail—photography, copy, product framing, and trust—shapes how someone experiences a brand before they ever hold the item.',
        ],
      },
      {
        heading: 'The Craft of Building an Independent Store',
        paragraphs: [
          'Running an e-commerce project is equal parts creative direction and practical problem-solving. Every decision forces you to think clearly about what makes an object worth owning and how to present it honestly online.',
          'Northern Kings remains an ongoing venture in refining taste, expanding curated essentials, and learning the realities of digital retail step by step.',
        ],
      },
    ],
    dateLabel: 'E-COMMERCE / ENTREPRENEURSHIP',
    readTime: '6 MIN READ',
    ctaLabel: 'DISCOVER THE BRAND →',
    yearOrTag: 'Retail',
    statusMetric: 'DISCOVER THE BRAND',
    altText: 'Northern Kings Viking wooden mugs and northern craft still life',
    externalHref: 'https://www.northernkings.in',
    externalLabel: 'Visit www.northernkings.in',
    intensity: 4,
  },
  {
    id: 'journal-farmhouse-experiences',
    slug: 'the-art-of-living',
    num: '04',
    artKey: 'cedar',
    workArtKey: 'hospitality',
    title: 'The Art of Living',
    shortTitle: 'Farmhouse Experiences',
    badge: 'Travel / Hospitality',
    desc: 'Beautiful spaces, peaceful landscapes and unforgettable experiences. Exploring the relationship between architecture, hospitality, nature and the art of slowing down.',
    longDesc:
      'Through two farmhouses in Jammu and a broader appreciation for peaceful architecture and destinations, this chapter explores how thoughtful spaces help people slow down and celebrate.',
    excerpt:
      'Great spaces stay out of the way so nature, light, and unhurried company can take center stage.',
    openingParagraph:
      'Good architecture does more than shelter people—it changes the tempo of a conversation. Spending time hosting two farmhouses in Jammu has made me pay close attention to how greenery, open air, warm lighting, and thoughtful hospitality invite people to exhale.',
    sections: [
      {
        heading: 'Architecture, Nature & Slowing Down',
        paragraphs: [
          'We spend so much of modern life moving between rushed schedules and enclosed rooms that simply stepping onto an open lawn at dusk feels restorative. Peaceful landscapes, stone textures, and uncrowded spaces remind you how little is actually required to make an evening memorable.',
          'Whether drawing travel inspiration from quiet destinations or thinking through spatial details at home, I keep coming back to places where the environment does half the hosting.',
        ],
      },
      {
        heading: 'Hospitality Built Around Gatherings',
        paragraphs: [
          'With Farmhouse Experiences in Jammu, the focus is straightforward: giving guests a calm private setting for celebrations, intimate parties, and relaxed overnight stays away from city noise.',
          'Hospitality, at its best, is quiet attentiveness—making sure the space feels effortless so friends and families can focus completely on the people in front of them.',
        ],
      },
    ],
    dateLabel: 'TRAVEL / HOSPITALITY',
    readTime: '4 MIN READ',
    ctaLabel: 'EXPLORE THE JOURNEY →',
    yearOrTag: 'Hospitality',
    statusMetric: 'EXPLORE THE JOURNEY',
    altText: 'Stone farmhouse surrounded by lawns, trees, and water',
    intensity: 3,
  },
  {
    id: 'journal-digital-lab',
    slug: 'building-the-future',
    num: '05',
    artKey: 'study',
    workArtKey: 'digital',
    title: 'Building the Future',
    shortTitle: 'Digital Lab',
    badge: 'Development / Artificial Intelligence',
    desc: 'From ambitious ideas to working digital experiences. Exploring artificial intelligence, automation, creative technology and the process of building things that once seemed impossible.',
    longDesc:
      'Inside Digital Lab, curiosity meets software architecture—exploring AI systems, autonomous workflows, local AI experiments, and expressive web builds designed to make technology feel human.',
    excerpt:
      'The best part of building today is turning a late-night "what if" into working software you can test by sunrise.',
    openingParagraph:
      'Technology is most exciting at the edge where an ambitious question turns into working code. Digital Lab is my workspace for exploring modern web applications, SaaS concepts, AI research, autonomous agents, and practical automation systems.',
    sections: [
      {
        heading: 'Beyond Predictable Templates',
        paragraphs: [
          'Too much software looks and feels assembled from the exact same ten parts. In my own builds—whether custom websites or interactive web products—I try to understand the real problem first and pair solid engineering with tactile visual identity.',
          'I learn by doing: building prototypes, inspecting how systems break under edge cases, and iterating until an interface feels natural rather than mechanical.',
        ],
      },
      {
        heading: 'AI Systems, Local Models & Automation',
        paragraphs: [
          'A growing part of my exploration revolves around artificial intelligence and automation workflows—testing how intelligent agents, local AI setups, and structured tooling can remove repetitive friction and help small teams or brands move faster.',
          'The goal is never complexity for its own sake. The obsession remains simple: making capable technology feel intuitive, reliable, and distinctly human.',
        ],
      },
    ],
    dateLabel: 'DEVELOPMENT / ARTIFICIAL INTELLIGENCE',
    readTime: '6 MIN READ',
    ctaLabel: 'ENTER THE LAB →',
    yearOrTag: 'AI & Web',
    statusMetric: 'ENTER THE LAB',
    altText: 'Marble sculptor figure working on a glowing laptop in Digital Lab',
    intensity: 4,
  },
  {
    id: 'journal-markets-trading',
    slug: 'the-market-diaries',
    num: '06',
    artKey: 'notebook',
    workArtKey: 'markets',
    title: 'The Market Diaries',
    shortTitle: 'Markets & Trading',
    badge: 'Financial Markets / Trading',
    desc: 'The markets reward patience and punish assumptions. Documenting the learning journey through price action, market behaviour, trading psychology and financial discipline.',
    longDesc:
      'An honest study log across Indian equities, international markets, metals, oil, and crypto—focusing on candlestick structure, trading psychology, and risk discipline.',
    excerpt:
      'The markets reward patience and punish assumptions—every chart is a test of temperament before strategy.',
    openingParagraph:
      'Few environments expose impatience or ego faster than a live price chart. Watching Indian stock markets, global indices, metals, commodities like oil, and cryptocurrency markets has become an ongoing education in reading collective human behaviour through price action.',
    sections: [
      {
        heading: 'Studying Price Action Without Noise',
        paragraphs: [
          'Rather than chasing hot opinions, my focus stays on foundational observation: how candlesticks form around key levels, how liquidity reacts to sentiment shifts, and how different asset classes—equities, commodities, and crypto—move in distinct rhythms.',
          'Approaching markets as a student rather than a prophet keeps the emphasis on process, context, and repeatable rules.',
        ],
      },
      {
        heading: 'Psychology & Risk Management First',
        paragraphs: [
          'Technical patterns are easy to memorize in hindsight; following risk management in real time is the harder discipline. Knowing when not to act, sizing cautiously, and accepting uncertainty without emotional tilt matter far more than any single setup.',
          'The Market Diaries is simply a notebook of ongoing lessons—documenting what studying global markets teaches about patience, humility, and steady decision-making.',
        ],
      },
    ],
    dateLabel: 'FINANCIAL MARKETS / TRADING',
    readTime: '5 MIN READ',
    ctaLabel: 'READ MARKET NOTES →',
    yearOrTag: 'Markets',
    statusMetric: 'READ MARKET NOTES',
    altText: 'Trader illustration against green and red candlestick chart',
    intensity: 2,
  },
];

export const STUDIO_PLACES: StudioLocation[] = [
  {
    code: 'Base 01',
    city: 'Jammu · 181206',
    neighborhood: 'Machine Domana, Jammu, J&K',
    focus: 'Software engineering, data science notebooks, WebGL prototyping, and morning field notes',
    rhythm: '6:00 AM',
    cadence: 'Primary Desk',
    status: 'Here now',
  },
  {
    code: 'Base 02',
    city: 'Srinagar',
    neighborhood: 'Dal Gate & Old Quarter',
    focus: 'Long-form storytelling, autumn field notes, architectural studies',
    rhythm: 'Seasonal',
    cadence: 'Field Desk',
    status: 'Writing',
  },
  {
    code: 'Base 03',
    city: 'Katra & Trikuta',
    neighborhood: 'Foothills & Cedar Trails',
    focus: 'Silent retreats, structural editing, long-distance essays',
    rhythm: 'Weekends',
    cadence: 'Trail Pass',
    status: 'Sketching',
  },
];

export const QUOTES: Array<[string, string, string]> = [
  [
    "Avinash's writing carries the rare calm of someone who actually watches the dawn before opening a laptop.",
    'Riya Sharma',
    'Senior Editor, Northlight Press',
  ],
  [
    'Every interface he ships feels tactile — like ink pressing onto warm cotton paper.',
    'Arjun Mehta',
    'Product Designer, Mumbai',
  ],
  [
    'I opened one essay on Jammu and ended up reading the entire Albatross series in one sitting.',
    'Kabir Tiwari',
    'Creative Director',
  ],
  [
    'Rare combination: ruthless technical craft paired with deeply human storytelling.',
    'Neha Raina',
    'Founder, Foothill Studio',
  ],
  [
    'Made slow, shipped fast is not a slogan for him — it shows in every paragraph and interaction.',
    'Dev Rathore',
    'Software Architect',
  ],
  [
    'His field notes make mist, stone, and quiet mornings feel close enough to touch.',
    'Sana Kaul',
    'Independent Journalist',
  ],
];

export const TICKER_ITEMS = JOURNAL_STORIES.map((w) => w.title);
