import { useEffect, useRef, useState, type FC, type ReactNode } from 'react';
import { animate } from 'motion';
import {
  ArrowLeft,
  ArrowUpRight,
  Compass,
  Gamepad2,
  Instagram,
  Layers,
  Mail,
  MapPin,
  ShieldCheck,
  Sparkles,
  Trees,
  TrendingUp,
  Youtube,
} from 'lucide-react';
import { JOURNAL_STORIES, PROFILE, type PageRoute } from '../data/portfolioData.ts';
import {
  DIGITAL_LAB_PILLARS,
  DIGITAL_LAB_STACK,
  FARMHOUSE_EXPERIENCES_LIST,
  FARMHOUSE_PROPERTIES,
  GAMING_SHOWCASE_CATEGORIES,
  GAMING_UNIVERSE_PILLARS,
  getAdjacentWorkDetails,
  MARKETS_STUDY_PILLARS,
  PERSONAL_ARCHIVE_ABOUT,
  PERSONAL_INTERESTS,
  WORK_DETAIL_CHAPTERS,
  WORK_SOCIAL_CONFIG,
  type EditableSocialLink,
  type WorkDetailBase,
  type WorkDetailSlug,
} from '../data/workDetailsData.ts';
import { WORK_SVGS } from '../utils/storyArt.ts';
import { ArrowIcon, emblemBg } from './BrandMark.tsx';
import { DigitalLabAccountPanel } from './DigitalLabAccountPanel.tsx';
import { DigitalLabSkillsSection } from './DigitalLabSkillsSection.tsx';
import { HeroShowcaseMedia } from './HeroShowcaseMedia.tsx';
import { NorthernKingsShowcase } from './NorthernKingsShowcase.tsx';

export interface WorkDetailPageProps {
  slug: WorkDetailSlug;
  onSelectWork: (slug: WorkDetailSlug) => void;
  onBackToSelectedWork: () => void;
  onNavigate: (route: PageRoute, hash?: string) => void;
  onSelectArticle: (articleId: string) => void;
}

const EASE = [0.22, 1, 0.36, 1] as const;

const FacebookGlyph: FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
  </svg>
);

const PlatformIcon: FC<{ platform: EditableSocialLink['platform']; className?: string }> = ({
  platform,
  className = 'w-5 h-5',
}) => {
  switch (platform) {
    case 'Instagram':
      return <Instagram className={className} aria-hidden="true" />;
    case 'YouTube':
      return <Youtube className={className} aria-hidden="true" />;
    case 'Facebook':
      return <FacebookGlyph className={className} />;
  }
};

const SafeEditorialImage: FC<{
  src: string | null;
  alt: string;
  objectPosition?: string;
  fallbackArtKey: WorkDetailBase['artKey'];
  className?: string;
  contain?: boolean;
}> = ({ src, alt, objectPosition = 'center center', fallbackArtKey, className = '', contain = false }) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={`w-full h-full flex items-center justify-center ${className}`.trim()}
        style={{ background: emblemBg(fallbackArtKey) }}
        dangerouslySetInnerHTML={{ __html: WORK_SVGS[fallbackArtKey]() }}
      />
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      decoding="async"
      onError={() => setFailed(true)}
      className={`w-full h-full ${contain ? 'img--contain object-contain' : 'object-cover'} ${className}`.trim()}
      style={{ objectPosition }}
    />
  );
};

const SocialCardGrid: FC<{ links: EditableSocialLink[]; variantLabel: string }> = ({ links, variantLabel }) => (
  <div className={`grid grid-cols-1 ${links.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'} gap-6`}>
    {links.map((item) => (
      <article
        key={item.id}
        className="card-paper flex flex-col justify-between gap-6 transition-transform duration-300 hover:-translate-y-0.5"
      >
        <div>
          <div
            className="flex items-center justify-between gap-3 pb-4 mb-5 border-b"
            style={{ borderColor: 'var(--line)' }}
          >
            <span className="inline-flex items-center gap-2.5 label" style={{ color: 'var(--red)' }}>
              <span
                className="inline-flex items-center justify-center w-9 h-9 rounded-full"
                style={{ background: 'var(--cream)', color: 'var(--red)', border: '1.5px solid var(--line)' }}
              >
                <PlatformIcon platform={item.platform} className="w-4 h-4" />
              </span>
              {item.platform}
            </span>
            <span className="font-mono text-xs" style={{ color: 'var(--deep)', opacity: 0.72 }}>
              {variantLabel}
            </span>
          </div>

          <h3 className="font-extrabold text-2xl tracking-tight" style={{ color: 'var(--deep)' }}>
            {item.profileName}
          </h3>
          <p className="font-mono text-xs uppercase tracking-widest mt-1" style={{ color: 'var(--red)' }}>
            {item.handle}
          </p>
          <p className="text-sm leading-relaxed mt-3" style={{ color: 'var(--ink)', opacity: 0.88 }}>
            {item.description}
          </p>
        </div>

        <div className="pt-4 border-t flex items-center justify-between gap-3" style={{ borderColor: 'var(--line)' }}>
          <a
            href={item.url}
            target="_blank"
            rel="noreferrer"
            className="btn w-full justify-between"
          >
            <span>{item.ctaLabel}</span>
            <ArrowIcon />
          </a>
        </div>
      </article>
    ))}
  </div>
);

const SectionHeading: FC<{
  eyebrow: string;
  title: string;
  italic?: string;
  lead?: string;
}> = ({ eyebrow, title, italic, lead }) => (
  <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8 pb-5 border-b" style={{ borderColor: 'var(--line)' }}>
    <div>
      <div className="eyebrow label">{eyebrow}</div>
      <h2 className="h2" style={{ fontSize: 'clamp(32px, 4.4vw, 60px)' }}>
        {title} {italic && <em>{italic}</em>}
      </h2>
    </div>
    {lead && (
      <p className="text-base leading-relaxed max-w-md m-0" style={{ color: 'var(--ink)', opacity: 0.84 }}>
        {lead}
      </p>
    )}
  </div>
);

const PersonalArchiveContent: FC<{
  onNavigate: (route: PageRoute, hash?: string) => void;
}> = ({ onNavigate }) => (
  <div className="space-y-20">
    {/* About Me */}
    <section aria-labelledby="personal-about-heading">
      <SectionHeading
        eyebrow="About Me · Personal Archive"
        title="Beyond"
        italic="the Screen"
        lead="Known online as Albatross and across social feeds as @im.avish — building, learning, and documenting everyday life from Jammu."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5">
          <div className="card-paper space-y-5" style={{ borderColor: 'var(--deep)' }}>
            <div className="label" style={{ color: 'var(--red)' }}>
              THE IDENTITY · AVINASH PANDIT
            </div>
            <p className="font-serif italic text-3xl leading-snug" style={{ color: 'var(--deep)' }}>
              &ldquo;Somewhere Between Lost and Free, I Am Albatross.&rdquo;
            </p>
            <p className="text-base leading-relaxed" style={{ color: 'var(--ink)' }}>
              I&apos;m {PROFILE.ownerName} — {PROFILE.age} years old, {PROFILE.role}, building across software systems, AI experimentation, storytelling, competitive gaming, and independent ventures.
            </p>
            <dl className="pt-4 border-t space-y-3 text-sm" style={{ borderColor: 'var(--line)' }}>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="label opacity-65">Age &amp; Role</dt>
                <dd className="font-semibold text-right" style={{ color: 'var(--deep)' }}>
                  {PROFILE.age} yrs · {PROFILE.role}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="label opacity-65">Address</dt>
                <dd className="font-semibold text-right" style={{ color: 'var(--deep)' }}>{PROFILE.address}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="label opacity-65">WhatsApp</dt>
                <dd className="font-mono text-xs" style={{ color: 'var(--red)' }}>
                  <a href={PROFILE.whatsappHref} target="_blank" rel="noreferrer" className="underline">
                    {PROFILE.whatsapp}
                  </a>
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="label opacity-65">Instagram / YT</dt>
                <dd className="font-mono text-xs text-right" style={{ color: 'var(--red)' }}>
                  @im.avish · @imavinashpandit
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="label opacity-65">Online moniker</dt>
                <dd className="font-semibold" style={{ color: 'var(--deep)' }}>Albatross</dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="lg:col-span-7 divide-y" style={{ borderColor: 'var(--line)' }}>
          {PERSONAL_ARCHIVE_ABOUT.map((item) => (
            <div key={item.num} className="py-5 first:pt-0 last:pb-0" style={{ borderColor: 'var(--line)' }}>
              <div className="flex items-baseline gap-4">
                <span className="font-mono text-xs font-medium" style={{ color: 'var(--red)' }}>
                  {item.num}
                </span>
                <div>
                  <h3 className="font-extrabold text-xl tracking-tight" style={{ color: 'var(--deep)' }}>
                    {item.heading}
                  </h3>
                  <p className="text-base leading-relaxed mt-2" style={{ color: 'var(--ink)', opacity: 0.9 }}>
                    {item.body}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>

    {/* My Social Universe */}
    <section aria-labelledby="personal-socials-heading">
      <SectionHeading
        eyebrow="My Social Universe · Personal Channels"
        title="Around"
        italic="the Internet"
        lead="Active windows into everyday life on Instagram (@im.avish), personal films on YouTube (@imavinashpandit), and documentary essays (@echoesofempire-avi)."
      />
      <SocialCardGrid links={WORK_SOCIAL_CONFIG.personalArchive} variantLabel="Official Channel" />
    </section>

    {/* My Interests */}
    <section aria-labelledby="personal-interests-heading">
      <SectionHeading
        eyebrow="Curiosities & Focus Areas"
        title="My"
        italic="Interests"
        lead="The six subjects that keep me asking questions, taking notes, and starting new projects."
      />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {PERSONAL_INTERESTS.map((interest) => (
          <article key={interest.num} className="card-paper flex flex-col justify-between gap-4">
            <div>
              <div className="font-mono text-xs font-medium mb-3" style={{ color: 'var(--red)' }}>
                {interest.num} · FOCUS
              </div>
              <h3 className="font-extrabold text-xl tracking-tight" style={{ color: 'var(--deep)' }}>
                {interest.title}
              </h3>
              <p className="text-sm leading-relaxed mt-2.5" style={{ color: 'var(--ink)', opacity: 0.88 }}>
                {interest.desc}
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>

    {/* Closing Personal Note */}
    <section
      className="card-paper"
      style={{ background: 'var(--cream-2)', borderColor: 'var(--deep)' }}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-8 space-y-3">
          <div className="eyebrow label">Closing Note · Personal Archive</div>
          <h2 className="font-extrabold text-3xl sm:text-4xl tracking-tight" style={{ color: 'var(--deep)' }}>
            Always curious, always building.
          </h2>
          <p className="text-base leading-relaxed max-w-2xl" style={{ color: 'var(--ink)' }}>
            Whether you came here through photography, writing, Northern Kings, Digital Lab, or a shared interest across Jammu and beyond — my inbox is always open for thoughtful conversations and creative collaborations.
          </p>
        </div>
        <div className="lg:col-span-4 flex flex-wrap lg:justify-end gap-3">
          <button type="button" className="btn" onClick={() => onNavigate('contact')}>
            Contact Me <ArrowIcon />
          </button>
          <a href={`mailto:${PROFILE.email}`} className="btn btn--ghost">
            Email Avinash <ArrowIcon />
          </a>
        </div>
      </div>
    </section>
  </div>
);

const InvincibleAvinashContent: FC = () => (
  <div className="space-y-20">
    {/* About Gaming — Energetic high-contrast editorial spread */}
    <section>
      <SectionHeading
        eyebrow="Gaming Identity · Separate Arena"
        title="The"
        italic="Gaming Universe"
        lead="Invincible Avinash is my dedicated gaming persona — separate from my personal archive and built around high-tempo play, spontaneous challenges, and fun."
      />

      <div
        className="card-paper mb-8"
        style={{ background: 'var(--char)', color: 'var(--cream)', borderColor: 'var(--red)' }}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 space-y-3">
            <div className="label inline-flex items-center gap-2" style={{ color: '#FF7D5C' }}>
              <Gamepad2 className="w-4 h-4" aria-hidden="true" />
              RESPAWN &amp; REPEAT · DEDICATED GAMING BRAND
            </div>
            <h3 className="font-extrabold text-2xl sm:text-4xl tracking-tight" style={{ color: 'var(--cream)' }}>
              Built purely for instinct, reflexes &amp; unscripted gaming moments.
            </h3>
            <p className="text-base leading-relaxed" style={{ color: 'rgba(243, 234, 219, 0.86)' }}>
              Keeping Invincible Avinash in its own lane gives tactical gameplay, chaotic squad lobbies, and open-world exploration full room to shine without mixing with everyday lifestyle feeds.
            </p>
          </div>
          <div className="lg:col-span-4 flex flex-wrap lg:justify-end gap-3">
            <a
              href={WORK_SOCIAL_CONFIG.invincibleAvinash[0].url}
              target="_blank"
              rel="noreferrer"
              className="btn"
            >
              Watch on YouTube <ArrowIcon />
            </a>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {GAMING_UNIVERSE_PILLARS.map((item) => (
          <article key={item.num} className="card-paper">
            <div className="font-mono text-xs font-medium mb-3" style={{ color: 'var(--red)' }}>
              {item.num} · ARENA
            </div>
            <h3 className="font-extrabold text-2xl tracking-tight" style={{ color: 'var(--deep)' }}>
              {item.title}
            </h3>
            <p className="text-sm leading-relaxed mt-2.5" style={{ color: 'var(--ink)', opacity: 0.88 }}>
              {item.desc}
            </p>
          </article>
        ))}
      </div>
    </section>

    {/* Gaming Platforms */}
    <section>
      <SectionHeading
        eyebrow="Channels & Community"
        title="Gaming"
        italic="Platforms"
        lead="Follow Invincible Avinash across YouTube (@InvincibleAvinash) and Instagram (@invincibleavinash)."
      />
      <SocialCardGrid links={WORK_SOCIAL_CONFIG.invincibleAvinash} variantLabel="Gaming Brand" />
    </section>

    {/* Games & Content */}
    <section>
      <SectionHeading
        eyebrow="Genres & Highlights"
        title="Games &"
        italic="Content"
        lead="From sharp tactical gunfights to vast open-world adventures and highlight cuts."
      />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5">
          <div
            className="journal__thumb"
            style={{ aspectRatio: '4 / 5', background: '#050505' }}
          >
            <SafeEditorialImage
              src="/assets/aistudio/InvincibleAvinash_fd0905ab.jpeg"
              alt="Invincible Avinash gaming showcase artwork"
              objectPosition="center center"
              fallbackArtKey="gaming"
              contain
            />
          </div>
          <p className="font-mono text-xs uppercase tracking-wider mt-3" style={{ color: 'var(--deep)', opacity: 0.78 }}>
            INVINCIBLE AVINASH · ORIGINAL GAMING IDENTITY ARTWORK
          </p>
        </div>

        <div className="lg:col-span-7 space-y-4">
          {GAMING_SHOWCASE_CATEGORIES.map((cat) => (
            <article key={cat.num} className="card-paper">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <span className="font-mono text-xs font-medium" style={{ color: 'var(--red)' }}>
                  {cat.num} · {cat.visualTag}
                </span>
              </div>
              <h3 className="font-extrabold text-2xl tracking-tight" style={{ color: 'var(--deep)' }}>
                {cat.title}
              </h3>
              <p className="text-sm sm:text-base leading-relaxed mt-2" style={{ color: 'var(--ink)', opacity: 0.88 }}>
                {cat.desc}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>

    {/* Closing Gaming CTAs */}
    <section
      className="card-paper"
      style={{ background: 'var(--cream-2)', borderColor: 'var(--deep)' }}
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="eyebrow label">Join the Lobby · Invincible Avinash</div>
          <h2 className="font-extrabold text-3xl sm:text-4xl tracking-tight" style={{ color: 'var(--deep)' }}>
            Catch the next run across platforms.
          </h2>
          <p className="text-base leading-relaxed" style={{ color: 'var(--ink)' }}>
            Subscribe on YouTube (@InvincibleAvinash) or follow short highlights on Instagram (@invincibleavinash).
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <a
            href={WORK_SOCIAL_CONFIG.invincibleAvinash[0].url}
            target="_blank"
            rel="noreferrer"
            className="btn"
          >
            Subscribe on YouTube <ArrowIcon />
          </a>
          <a
            href={WORK_SOCIAL_CONFIG.invincibleAvinash[1].url}
            target="_blank"
            rel="noreferrer"
            className="btn btn--ghost"
          >
            Follow on Instagram <ArrowIcon />
          </a>
        </div>
      </div>
    </section>
  </div>
);

const NorthernKingsContent: FC = () => <NorthernKingsShowcase />;

const FarmhouseExperiencesContent: FC<{
  onNavigate: (route: PageRoute, hash?: string) => void;
}> = ({ onNavigate }) => (
  <div className="space-y-20">
    {/* About Concept */}
    <section>
      <SectionHeading
        eyebrow="Hospitality Concept · Two Farmhouses in Jammu"
        title="Space to"
        italic="Slow Down"
        lead="Bringing people together across peaceful green surroundings for celebrations, private gatherings, and quiet overnight stays."
      />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-5 text-base sm:text-lg leading-relaxed" style={{ color: 'var(--ink)' }}>
          <p className="font-semibold text-xl sm:text-2xl leading-snug" style={{ color: 'var(--deep)' }}>
            Good hospitality never feels hurried — it gives friends and families quiet breathing room away from city noise.
          </p>
          <p>
            Our real estate and hospitality venture spans two private farmhouses in Jammu curated around natural greenery, warm outdoor air, peaceful surroundings, and unhurried gatherings.
          </p>
          <p>
            Whether hosting milestone celebrations, relaxed weekend getaways, family events, or memorable overnight stays, the focus remains simple: peaceful spaces where the company comes first.
          </p>
        </div>
        <div className="lg:col-span-5">
          <div className="card-paper space-y-4" style={{ borderColor: 'var(--deep)' }}>
            <div className="label flex items-center gap-2" style={{ color: 'var(--red)' }}>
              <Trees className="w-4 h-4" aria-hidden="true" /> WHAT MAKES IT WORK
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm font-medium" style={{ color: 'var(--deep)' }}>
              {[
                'Peaceful surroundings',
                'Celebrations',
                'Private gatherings',
                'Family experiences',
                'Weekend getaways',
                'Memorable overnight stays',
              ].map((focus) => (
                <div key={focus} className="p-3 border" style={{ borderColor: 'var(--line)', background: 'var(--cream)' }}>
                  {focus}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>

    {/* Our Experiences */}
    <section>
      <SectionHeading
        eyebrow="Gatherings & Retreats"
        title="Our"
        italic="Experiences"
        lead="Five ways guests experience calm evenings and private celebrations in Jammu."
      />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {FARMHOUSE_EXPERIENCES_LIST.map((exp) => (
          <article key={exp.num} className="card-paper">
            <div className="font-mono text-xs font-medium mb-3" style={{ color: 'var(--red)' }}>
              {exp.num} · EXPERIENCE
            </div>
            <h3 className="font-extrabold text-2xl tracking-tight" style={{ color: 'var(--deep)' }}>
              {exp.title}
            </h3>
            <p className="text-sm leading-relaxed mt-2.5" style={{ color: 'var(--ink)', opacity: 0.88 }}>
              {exp.desc}
            </p>
          </article>
        ))}
      </div>
    </section>

    {/* Property Showcase (Two Properties) */}
    <section>
      <SectionHeading
        eyebrow="Two Private Settings · Jammu"
        title="Property"
        italic="Showcase"
        lead="Two distinct farmhouse settings created for peaceful escapes and private hosting."
      />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {FARMHOUSE_PROPERTIES.map((prop) => (
          <article key={prop.num} className="card-paper flex flex-col justify-between gap-6" style={{ borderColor: 'var(--deep)' }}>
            <div>
              <div className="journal__thumb mb-5" style={{ aspectRatio: '16 / 10', background: '#2A2B18' }}>
                <SafeEditorialImage src={prop.image} alt={prop.imageAlt} fallbackArtKey="hospitality" />
              </div>
              <div className="flex items-center justify-between gap-3 pb-3 mb-3 border-b" style={{ borderColor: 'var(--line)' }}>
                <span className="label" style={{ color: 'var(--red)' }}>
                  {prop.num}
                </span>
                <span className="font-mono text-xs inline-flex items-center gap-1.5" style={{ color: 'var(--deep)' }}>
                  <MapPin className="w-3.5 h-3.5" aria-hidden="true" /> {prop.location}
                </span>
              </div>
              <h3 className="font-extrabold text-2xl sm:text-3xl tracking-tight" style={{ color: 'var(--deep)' }}>
                {prop.name}
              </h3>
              <p className="text-base leading-relaxed mt-3" style={{ color: 'var(--ink)' }}>
                {prop.summary}
              </p>
              <ul className="mt-4 pt-4 border-t space-y-1.5 text-sm" style={{ borderColor: 'var(--line)', color: 'var(--deep)' }}>
                {prop.focusPoints.map((pt) => (
                  <li key={pt} className="flex items-center gap-2">
                    <span style={{ color: 'var(--red)' }} aria-hidden="true">·</span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="pt-2">
              <button type="button" className="btn" onClick={() => onNavigate('contact')}>
                Enquire for this Farmhouse <ArrowIcon />
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>

    {/* Contact & Enquiries */}
    <section className="card-paper" style={{ background: 'var(--cream-2)', borderColor: 'var(--deep)' }}>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 space-y-3">
          <div className="eyebrow label">Bookings &amp; Private Gatherings · Jammu</div>
          <h2 className="font-extrabold text-3xl sm:text-4xl tracking-tight" style={{ color: 'var(--deep)' }}>
            Planning an overnight stay or private celebration?
          </h2>
          <p className="text-base leading-relaxed" style={{ color: 'var(--ink)' }}>
            Reach out directly with your preferred gathering date, guest occasion, or questions — we coordinate every enquiry personally in {PROFILE.address}.
          </p>
        </div>
        <div className="lg:col-span-5 flex flex-wrap lg:justify-end gap-3">
          <button type="button" className="btn" onClick={() => onNavigate('contact')}>
            Enquire Now <ArrowIcon />
          </button>
          <a
            href={PROFILE.whatsappHref}
            target="_blank"
            rel="noreferrer"
            className="btn btn--ghost"
          >
            WhatsApp: {PROFILE.whatsapp} <ArrowIcon />
          </a>
          <a
            href={`mailto:${PROFILE.email}?subject=${encodeURIComponent('Farmhouse Experiences Enquiry — Jammu')}`}
            className="btn btn--ghost"
          >
            <Mail className="w-4 h-4" aria-hidden="true" /> {PROFILE.email}
          </a>
        </div>
      </div>
    </section>
  </div>
);

const DigitalLabContent: FC<{
  onNavigate: (route: PageRoute, hash?: string) => void;
}> = ({ onNavigate }) => (
  <div className="space-y-20">
    {/* About Digital Lab */}
    <section>
      <SectionHeading
        eyebrow="About Digital Lab · Build · Automate · Experiment"
        title="Technology Meets"
        italic="Imagination"
        lead="Exploring artificial intelligence, autonomous workflows, SaaS concepts, and bespoke web systems by prototyping real ideas."
      />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-6 space-y-4 text-base sm:text-lg leading-relaxed" style={{ color: 'var(--ink)' }}>
          <p className="font-semibold text-xl sm:text-2xl leading-snug" style={{ color: 'var(--deep)' }}>
            Explore an idea, understand the problem clearly, and build software that feels genuinely human.
          </p>
          <p>
            Inside Digital Lab, I research modern AI systems, wire up workflow automations, architect web applications, and test independent SaaS tools — iterating fast from rough concept to working interactive builds.
          </p>
        </div>
        <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {DIGITAL_LAB_PILLARS.map((pillar, i) => (
            <div key={pillar} className="card-paper flex items-center gap-3 py-4">
              <span className="font-mono text-xs font-medium" style={{ color: 'var(--red)' }}>
                0{i + 1}
              </span>
              <span className="font-bold text-base" style={{ color: 'var(--deep)' }}>
                {pillar}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>

    {/* Claude Skills Vault, 3-Channel YouTube Gate & Animated Terminal Install Guide */}
    <DigitalLabSkillsSection />

    {/* Customer Accounts & Private Vault (Supabase Backend Ready — No Payments Yet) */}
    <DigitalLabAccountPanel />

    {/* Technology & Tools */}
    <section>
      <SectionHeading
        eyebrow="Stack & Platforms"
        title="Technology &"
        italic="Tools"
        lead="Real languages, graphics frameworks, and AI workflow environments powering current builds."
      />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {DIGITAL_LAB_STACK.map((group) => (
          <div key={group.group} className="card-paper">
            <div className="label flex items-center gap-2 mb-4" style={{ color: 'var(--red)' }}>
              <Layers className="w-4 h-4" aria-hidden="true" /> {group.group}
            </div>
            <ul className="space-y-2.5 text-sm font-medium" style={{ color: 'var(--deep)' }}>
              {group.items.map((tech) => (
                <li
                  key={tech}
                  className="pb-2 border-b last:border-b-0 last:pb-0 flex items-center gap-2"
                  style={{ borderColor: 'var(--line)' }}
                >
                  <span style={{ color: 'var(--red)' }} aria-hidden="true">·</span>
                  <span>{tech}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>

    {/* Collaboration CTA */}
    <section className="card-paper" style={{ background: 'var(--cream-2)', borderColor: 'var(--deep)' }}>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-8 space-y-3">
          <div className="eyebrow label">Collaborate · Digital Projects &amp; AI Automation</div>
          <h2 className="font-extrabold text-3xl sm:text-4xl tracking-tight" style={{ color: 'var(--deep)' }}>
            Have a website, SaaS product, or AI workflow in mind?
          </h2>
          <p className="text-base leading-relaxed" style={{ color: 'var(--ink)' }}>
            I partner on bespoke web builds, creative technology prototypes, and automated AI systems tailored to clear goals.
          </p>
        </div>
        <div className="lg:col-span-4 flex flex-wrap lg:justify-end gap-3">
          <button type="button" className="btn" onClick={() => onNavigate('contact')}>
            Start a Digital Project <ArrowIcon />
          </button>
        </div>
      </div>
    </section>
  </div>
);

const MarketsTradingContent: FC<{
  onSelectArticle: (articleId: string) => void;
}> = ({ onSelectArticle }) => {
  const marketJournal = JOURNAL_STORIES.find((s) => s.id === 'journal-markets-trading') || JOURNAL_STORIES[5];

  return (
    <div className="space-y-20">
      {/* About Markets & Trading */}
      <section>
        <SectionHeading
          eyebrow="Personal Study Log · Global Ecosystems"
          title="Continuous"
          italic="Learning"
          lead="Studying price action, cross-market behaviour, and discipline across Indian equities, global indices, metals, commodities, and crypto."
        />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-5 text-base sm:text-lg leading-relaxed" style={{ color: 'var(--ink)' }}>
            <p className="font-semibold text-xl sm:text-2xl leading-snug" style={{ color: 'var(--deep)' }}>
              The markets reward patience and punish assumptions — every session tests emotional control long before technical analysis.
            </p>
            <p>
              Markets &amp; Trading documents my personal educational journey observing financial markets: how price responds around structural liquidity, how commodities and equities react to global cycles, and how trader psychology determines consistency.
            </p>
          </div>
          <div className="lg:col-span-5">
            <div className="card-paper" style={{ borderColor: 'var(--deep)' }}>
              <div className="label flex items-center gap-2 mb-4" style={{ color: 'var(--red)' }}>
                <TrendingUp className="w-4 h-4" aria-hidden="true" /> MARKETS FOLLOWED
              </div>
              <ul className="space-y-2.5 text-sm font-medium" style={{ color: 'var(--deep)' }}>
                {[
                  'Indian stock markets',
                  'International markets',
                  'Precious and industrial metals',
                  'Oil and commodities',
                  'Cryptocurrency markets',
                ].map((mkt, i) => (
                  <li
                    key={mkt}
                    className="flex items-center gap-3 pb-2.5 border-b last:border-b-0 last:pb-0"
                    style={{ borderColor: 'var(--line)' }}
                  >
                    <span className="font-mono text-xs" style={{ color: 'var(--red)' }}>
                      0{i + 1}
                    </span>
                    <span>{mkt}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Six Market Study Pillars */}
      <section>
        <SectionHeading
          eyebrow="Study Disciplines"
          title="Research &"
          italic="Observation"
          lead="Core areas studied regularly to sharpen chart reading, context, and risk management."
        />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {MARKETS_STUDY_PILLARS.map((study) => (
            <article key={study.num} className="card-paper">
              <div className="font-mono text-xs font-medium mb-3" style={{ color: 'var(--red)' }}>
                {study.num} · STUDY AREA
              </div>
              <h3 className="font-extrabold text-xl tracking-tight" style={{ color: 'var(--deep)' }}>
                {study.title}
              </h3>
              <p className="text-sm leading-relaxed mt-2.5" style={{ color: 'var(--ink)', opacity: 0.88 }}>
                {study.desc}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Research Journal */}
      <section>
        <SectionHeading
          eyebrow="Field Notes & Essays · Journal"
          title="Research"
          italic="Journal"
          lead="Published essays and notebooks examining price action, temperament, and trading lessons."
        />
        <div className="card-paper" style={{ borderColor: 'var(--deep)' }}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5">
              <div className="journal__thumb" style={{ aspectRatio: '16 / 10', background: '#FFF9EF' }}>
                <SafeEditorialImage
                  src="/src/assets/images/jammu_notebook_1798102403323.jpg"
                  alt="Field notebook for documenting market observations and price behaviour"
                  fallbackArtKey="markets"
                />
              </div>
            </div>
            <div className="lg:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center gap-3 label" style={{ color: 'var(--red)' }}>
                <span>{marketJournal.num}</span>
                <span>·</span>
                <span>{marketJournal.dateLabel}</span>
                <span>·</span>
                <span>{marketJournal.readTime}</span>
              </div>
              <h3 className="font-extrabold text-3xl tracking-tight" style={{ color: 'var(--deep)' }}>
                {marketJournal.title}
              </h3>
              <p className="font-serif italic text-xl leading-snug" style={{ color: 'var(--red)' }}>
                &ldquo;{marketJournal.excerpt}&rdquo;
              </p>
              <p className="text-base leading-relaxed" style={{ color: 'var(--ink)' }}>
                {marketJournal.openingParagraph}
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  className="btn"
                  onClick={() => onSelectArticle(marketJournal.id)}
                >
                  Read Full Essay in Journal <ArrowIcon />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mandatory Educational Disclaimer */}
      <section className="card-paper" style={{ background: 'var(--cream-2)', borderColor: 'var(--deep)' }}>
        <div className="flex flex-col sm:flex-row items-start gap-4">
          <ShieldCheck className="w-6 h-6 flex-shrink-0 mt-1" style={{ color: 'var(--red)' }} aria-hidden="true" />
          <div className="space-y-1.5">
            <div className="label" style={{ color: 'var(--red)' }}>
              EDUCATIONAL &amp; RESEARCH NOTICE
            </div>
            <p className="text-sm sm:text-base leading-relaxed" style={{ color: 'var(--deep)' }}>
              This page documents personal market education, study notes, and independent observations by {PROFILE.ownerName}. Nothing published here constitutes financial, investment, or trading advice, nor should any note be interpreted as a recommendation to buy or sell any security or asset.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

export const WorkDetailPage: FC<WorkDetailPageProps> = ({
  slug,
  onSelectWork,
  onBackToSelectedWork,
  onNavigate,
  onSelectArticle,
}) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const chapter = WORK_DETAIL_CHAPTERS.find((c) => c.slug === slug) || WORK_DETAIL_CHAPTERS[0];
  const { prev, next } = getAdjacentWorkDetails(chapter.slug);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctrl = animate(
      el,
      { opacity: [0.92, 1], y: [14, 0] },
      { duration: 0.42, ease: EASE }
    );
    return () => ctrl.stop();
  }, [chapter.slug]);

  const renderHeroPrimaryAction = (): ReactNode => {
    switch (chapter.slug) {
      case 'northern-kings':
        return (
          <a
            href={WORK_SOCIAL_CONFIG.northernKingsStoreUrl}
            target="_blank"
            rel="noreferrer"
            className="btn"
          >
            Explore the Collection <ArrowIcon />
          </a>
        );
      case 'invincible-avinash':
        return (
          <a
            href={WORK_SOCIAL_CONFIG.invincibleAvinash[0].url}
            target="_blank"
            rel="noreferrer"
            className="btn"
          >
            Visit Gaming Channel <ArrowIcon />
          </a>
        );
      case 'farmhouse-experiences':
        return (
          <button type="button" className="btn" onClick={() => onNavigate('contact')}>
            Enquire Now <ArrowIcon />
          </button>
        );
      case 'digital-lab':
        return null;
      case 'markets-trading':
        return (
          <button
            type="button"
            className="btn"
            onClick={() => onSelectArticle('journal-markets-trading')}
          >
            Read The Market Diaries <ArrowIcon />
          </button>
        );
      case 'personal-archive':
      default:
        return (
          <button type="button" className="btn" onClick={() => onNavigate('contact')}>
            Contact Avinash <ArrowIcon />
          </button>
        );
    }
  };

  return (
    <div ref={wrapRef} className="page-wrap">
      {/* Top Chapter Navigation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8 pb-4 border-b" style={{ borderColor: 'var(--line)' }}>
        <button
          type="button"
          className="btn btn--ghost"
          onClick={onBackToSelectedWork}
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to Selected Work
        </button>

        <div className="flex flex-wrap items-center gap-3 label" style={{ color: 'var(--deep)' }}>
          <span>CHAPTER {chapter.num} / 06</span>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onNavigate('work')}
            className="underline hover:opacity-75"
            style={{ color: 'var(--red)' }}
          >
            All Chapters Archive
          </button>
        </div>
      </div>

      {/* Editorial Chapter Hero */}
      <header className="page-hero">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between gap-6">
            <div>
              <div className="eyebrow label">
                {chapter.num} · {chapter.categoryLabel}
              </div>
              <h1 className="h2">
                {chapter.heroTitle} <em>{chapter.heroItalic}</em>
              </h1>
              <p className="page-lead">{chapter.heroSubtitle}</p>
              <p className="text-base sm:text-lg leading-relaxed mt-5 max-w-2xl" style={{ color: 'var(--ink)' }}>
                {chapter.heroIntro}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {renderHeroPrimaryAction()}
              <button
                type="button"
                className="btn btn--ghost"
                onClick={onBackToSelectedWork}
              >
                All 6 Selected Works <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 flex items-center">
            <HeroShowcaseMedia
              frames={
                chapter.heroGallery && chapter.heroGallery.length > 0
                  ? chapter.heroGallery
                  : [
                      {
                        src: chapter.heroImage,
                        alt: chapter.heroImageAlt,
                        label: chapter.categoryLabel,
                      },
                    ]
              }
              fallbackArtKey={chapter.artKey}
              objectPosition={chapter.heroImagePos}
              contain={Boolean(chapter.heroImageContain)}
              aspectRatio={chapter.heroImageAspect || '4 / 3'}
              background={chapter.heroImageBg}
            />
          </div>
        </div>
      </header>

      {/* Dedicated Chapter Content */}
      {chapter.slug === 'personal-archive' && <PersonalArchiveContent onNavigate={onNavigate} />}
      {chapter.slug === 'invincible-avinash' && <InvincibleAvinashContent />}
      {chapter.slug === 'northern-kings' && <NorthernKingsContent />}
      {chapter.slug === 'farmhouse-experiences' && <FarmhouseExperiencesContent onNavigate={onNavigate} />}
      {chapter.slug === 'digital-lab' && <DigitalLabContent onNavigate={onNavigate} />}
      {chapter.slug === 'markets-trading' && <MarketsTradingContent onSelectArticle={onSelectArticle} />}

      {/* Chapter-to-Chapter Footer Switcher */}
      <nav
        aria-label="Chapter Navigation"
        className="mt-20 pt-10 border-t grid grid-cols-1 md:grid-cols-3 gap-5 items-center"
        style={{ borderColor: 'var(--deep)' }}
      >
        <div>
          {prev ? (
            <button
              type="button"
              onClick={() => onSelectWork(prev.slug)}
              className="card-paper w-full text-left transition-transform duration-200 hover:-translate-y-0.5"
            >
              <span className="label block mb-1" style={{ color: 'var(--red)' }}>
                ← Previous Chapter · {prev.num}
              </span>
              <span className="font-extrabold text-xl tracking-tight block" style={{ color: 'var(--deep)' }}>
                {prev.pageTitle}
              </span>
            </button>
          ) : (
            <div className="label opacity-50" style={{ color: 'var(--deep)' }}>
              <Compass className="w-4 h-4 inline mr-1.5" aria-hidden="true" /> First Chapter
            </div>
          )}
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            className="btn btn--ghost"
            onClick={onBackToSelectedWork}
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            Back to Selected Work
          </button>
        </div>

        <div className="md:text-right">
          {next ? (
            <button
              type="button"
              onClick={() => onSelectWork(next.slug)}
              className="card-paper w-full md:text-right transition-transform duration-200 hover:-translate-y-0.5"
            >
              <span className="label block mb-1" style={{ color: 'var(--red)' }}>
                Next Chapter · {next.num} →
              </span>
              <span className="font-extrabold text-xl tracking-tight block" style={{ color: 'var(--deep)' }}>
                {next.pageTitle}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onSelectWork(WORK_DETAIL_CHAPTERS[0].slug)}
              className="card-paper w-full md:text-right transition-transform duration-200 hover:-translate-y-0.5"
            >
              <span className="label block mb-1" style={{ color: 'var(--red)' }}>
                Return to Start · 01 →
              </span>
              <span className="font-extrabold text-xl tracking-tight block" style={{ color: 'var(--deep)' }}>
                Personal Archive
              </span>
            </button>
          )}
        </div>
      </nav>
    </div>
  );
};
