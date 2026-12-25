import { useState, type FC, type FormEvent } from 'react';
import { Bookmark, Check, Mail, MapPin, MessageCircle, Sparkles, X } from 'lucide-react';
import {
  JOURNAL_STORIES,
  PROFILE,
  STUDIO_PLACES,
  WORK_PIECES,
  type PageRoute,
  type WorkFilterGroup,
  type WorkPiece,
} from '../data/portfolioData.ts';
import { photoURL } from '../utils/storyArt.ts';
import {
  calculateReadingSummary,
  findJournalStory,
  getAdjacentJournalStories,
  validateBriefForm,
  type SavedPiece,
} from '../utils/folioLogic.ts';
import { ArrowIcon, emblemBg, SparkMeter, WorkEmblem } from './BrandMark.tsx';

interface WorkArchivePageProps {
  folio: SavedPiece[];
  selectedPieceId: string | null;
  onToggleSave: (pieceId: string) => void;
  onRemoveSaved: (pieceId: string) => void;
  onNavigate: (route: PageRoute) => void;
  onOpenDetail?: (pieceId: string) => void;
}

export const WorkArchivePage: FC<WorkArchivePageProps> = ({
  folio,
  selectedPieceId,
  onToggleSave,
  onRemoveSaved,
  onNavigate,
  onOpenDetail,
}) => {
  const [filter, setFilter] = useState<'all' | WorkFilterGroup>('all');
  const [activePiece, setActivePiece] = useState<WorkPiece | null>(() =>
    selectedPieceId ? WORK_PIECES.find((w) => w.id === selectedPieceId) || WORK_PIECES[0] : WORK_PIECES[0]
  );

  const summary = calculateReadingSummary(folio);
  const filteredPieces = WORK_PIECES.filter((piece) =>
    filter === 'all' ? true : piece.filterGroup === filter
  );

  return (
    <div className="page-wrap">
      <div className="page-hero">
        <div className="eyebrow label">Selected Work · {PROFILE.address}</div>
        <h1 className="h2">
          Work &amp; <em>Ventures</em>
        </h1>
        <p className="page-lead">
          Personal worlds, independent brands, hospitality experiences, digital systems, and market research from {PROFILE.ownerName}.
        </p>

        <div className="flex flex-wrap gap-2.5 mt-8">
          {[
            { id: 'all', label: 'All Work' },
            { id: 'identity', label: 'Personal & Gaming' },
            { id: 'ventures', label: 'Retail & Hospitality' },
            { id: 'systems', label: 'Digital & Markets' },
          ].map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id as typeof filter)}
                className="label px-4 py-2.5 transition-colors"
                style={{
                  borderRadius: '4px',
                  border: `1.5px solid ${active ? 'var(--red)' : 'var(--line)'}`,
                  background: active ? 'var(--red)' : 'var(--paper)',
                  color: active ? 'var(--cream)' : 'var(--deep)',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredPieces.map((piece) => {
            const isSaved = folio.some((f) => f.pieceId === piece.id);
            const isSelected = activePiece?.id === piece.id;
            return (
              <article
                key={piece.id}
                className="card-paper flex flex-col justify-between gap-5 cursor-pointer"
                style={{ borderColor: isSelected ? 'var(--red)' : 'var(--line)' }}
                onClick={() => setActivePiece(piece)}
              >
                <div>
                  <div className="flex items-start justify-between gap-4 mb-4">
                    <div
                      className="w-20 h-20 rounded-full overflow-hidden flex-shrink-0 border"
                      style={{ borderColor: 'var(--line)', background: emblemBg(piece.artKey) }}
                    >
                      <WorkEmblem artKey={piece.artKey} circle />
                    </div>
                    <div className="flex flex-col items-end gap-1.5">
                      <span className="label text-right" style={{ color: 'var(--red)' }}>
                        {piece.num} · {piece.categoryLabel}
                      </span>
                      <SparkMeter intensity={piece.intensity} />
                    </div>
                  </div>

                  <div className="flex items-baseline justify-between gap-2">
                    <h2
                      className="font-extrabold tracking-tight leading-tight"
                      style={{ fontSize: '23px', color: 'var(--deep)' }}
                    >
                      {piece.title}
                    </h2>
                    <span className="font-mono text-sm font-medium whitespace-nowrap" style={{ color: 'var(--red)' }}>
                      {piece.shortTag}
                    </span>
                  </div>

                  <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--ink)', opacity: 0.88 }}>
                    {piece.desc}
                  </p>
                </div>

                <div className="pt-4 border-t flex items-center justify-between gap-3" style={{ borderColor: 'var(--line)' }}>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (onOpenDetail) onOpenDetail(piece.id);
                      else setActivePiece(piece);
                    }}
                    className="label hover:underline text-left"
                    style={{ color: 'var(--red)' }}
                  >
                    Open Chapter →
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleSave(piece.id);
                    }}
                    className={isSaved ? 'btn btn--ghost' : 'btn'}
                    style={{ padding: '9px 14px' }}
                  >
                    {isSaved ? 'Saved' : 'Save'}
                    <Bookmark className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {/* Selected Category Detail & Saved Folio Drawer */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24 space-y-6">
          {activePiece && (
            <div className="card-paper" style={{ borderColor: 'var(--deep)' }}>
              <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b" style={{ borderColor: 'var(--line)' }}>
                <span className="label" style={{ color: 'var(--red)' }}>
                  {activePiece.num} · {activePiece.categoryLabel}
                </span>
                <span className="font-mono text-xs" style={{ color: 'var(--deep)' }}>
                  {activePiece.shortTag}
                </span>
              </div>

              <div
                className="journal__thumb mb-4"
                style={{
                  aspectRatio: '16 / 10',
                  background: emblemBg(activePiece.artKey),
                }}
              >
                <WorkEmblem artKey={activePiece.artKey} />
              </div>

              <h2 className="font-extrabold text-2xl tracking-tight" style={{ color: 'var(--deep)' }}>
                {activePiece.title}
              </h2>
              <p className="text-sm mt-3 leading-relaxed" style={{ color: 'var(--ink)' }}>
                {activePiece.desc}
              </p>
              <p className="font-serif italic text-lg mt-3 leading-snug" style={{ color: 'var(--red)' }}>
                {activePiece.extendedCopy}
              </p>

              <div className="mt-4 pt-4 border-t" style={{ borderColor: 'var(--line)' }}>
                <div className="label mb-2" style={{ color: 'var(--deep)' }}>
                  {activePiece.listHeading}
                </div>
                <ul className="space-y-1.5 text-sm" style={{ color: 'var(--ink)' }}>
                  {activePiece.listItems.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span style={{ color: 'var(--red)' }} aria-hidden="true">·</span>
                      {item.startsWith('http') ? (
                        <a
                          href={item}
                          target="_blank"
                          rel="noreferrer"
                          className="underline font-medium"
                          style={{ color: 'var(--red)' }}
                        >
                          {item}
                        </a>
                      ) : (
                        <span>{item}</span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-5 flex flex-wrap gap-3">
                {onOpenDetail && (
                  <button
                    type="button"
                    className="btn"
                    onClick={() => onOpenDetail(activePiece.id)}
                  >
                    Open Full Page <ArrowIcon />
                  </button>
                )}
                {activePiece.ctaHref ? (
                  <a
                    href={activePiece.ctaHref}
                    target="_blank"
                    rel="noreferrer"
                    className={onOpenDetail ? 'btn btn--ghost' : 'btn'}
                  >
                    {activePiece.ctaLabel} <ArrowIcon />
                  </a>
                ) : (
                  <button
                    type="button"
                    className={onOpenDetail ? 'btn btn--ghost' : 'btn'}
                    onClick={() => onNavigate(activePiece.ctaRoute || 'contact')}
                  >
                    {activePiece.ctaLabel} <ArrowIcon />
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="card-paper">
            <div className="flex items-center justify-between pb-3 mb-4 border-b" style={{ borderColor: 'var(--line)' }}>
              <div>
                <div className="label" style={{ color: 'var(--red)' }}>
                  {PROFILE.brandMark} Reading Folio
                </div>
                <h3 className="font-extrabold text-xl mt-0.5" style={{ color: 'var(--deep)' }}>
                  Saved Pieces
                </h3>
              </div>
              <span className="font-mono text-xs" style={{ color: 'var(--red)' }}>
                {summary.savedCount} saved · {summary.totalMinutes} min
              </span>
            </div>

            {folio.length === 0 ? (
              <p className="text-sm py-3" style={{ color: 'var(--ink)', opacity: 0.78 }}>
                Bookmark any story or build on the left to queue your reading list.
              </p>
            ) : (
              <div className="space-y-3">
                {folio.map((item) => {
                  const p = WORK_PIECES.find((w) => w.id === item.pieceId);
                  if (!p) return null;
                  return (
                    <div key={p.id} className="flex items-center justify-between gap-3 text-sm">
                      <button
                        type="button"
                        onClick={() => setActivePiece(p)}
                        className="text-left font-semibold truncate hover:underline"
                        style={{ color: 'var(--deep)' }}
                      >
                        {p.num} · {p.title}
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveSaved(p.id)}
                        aria-label={`Remove ${p.title} from saved folio`}
                        style={{ color: 'var(--red)' }}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};

export const JournalPage: FC<{
  selectedArticleId: string | null;
  onSelectArticle: (articleId: string | null) => void;
  onNavigate: (route: PageRoute) => void;
}> = ({ selectedArticleId, onSelectArticle, onNavigate }) => {
  const activeArticle = findJournalStory(selectedArticleId);
  const featured = JOURNAL_STORIES[0];

  if (activeArticle) {
    const { prev, next } = getAdjacentJournalStories(activeArticle.id);

    return (
      <div className="page-wrap">
        <div className="mb-6">
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => onSelectArticle(null)}
          >
            ← Return to Journal
          </button>
        </div>

        <article>
          <div className="page-hero">
            <div className="eyebrow label">
              {activeArticle.num} · {activeArticle.dateLabel} · {activeArticle.readTime}
            </div>
            <h1 className="h2">{activeArticle.title}</h1>
            <p className="page-lead">&ldquo;{activeArticle.excerpt}&rdquo;</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-8 space-y-8">
              <div
                className="journal__thumb"
                style={{ aspectRatio: '16 / 10', background: emblemBg(activeArticle.workArtKey) }}
              >
                <WorkEmblem artKey={activeArticle.workArtKey} />
              </div>

              <p
                className="text-xl sm:text-2xl leading-relaxed font-medium"
                style={{ color: 'var(--deep)' }}
              >
                {activeArticle.openingParagraph}
              </p>

              <div className="space-y-8">
                {activeArticle.sections.map((section) => (
                  <section
                    key={section.heading}
                    className="pt-6 border-t space-y-4"
                    style={{ borderColor: 'var(--line)' }}
                  >
                    <h2
                      className="font-extrabold text-2xl sm:text-3xl tracking-tight"
                      style={{ color: 'var(--deep)' }}
                    >
                      {section.heading}
                    </h2>
                    {section.paragraphs.map((paragraph, pIdx) => (
                      <p
                        key={pIdx}
                        className="text-base sm:text-lg leading-relaxed"
                        style={{ color: 'var(--ink)' }}
                      >
                        {paragraph}
                      </p>
                    ))}
                  </section>
                ))}
              </div>

              <div
                className="card-paper flex flex-wrap items-center justify-between gap-4"
                style={{ borderColor: 'var(--deep)' }}
              >
                <div className="flex flex-wrap gap-3">
                  {activeArticle.externalHref && (
                    <a
                      href={activeArticle.externalHref}
                      target="_blank"
                      rel="noreferrer"
                      className="btn"
                    >
                      {activeArticle.externalLabel || 'Visit Website'} <ArrowIcon />
                    </a>
                  )}
                  <button
                    type="button"
                    className={activeArticle.externalHref ? 'btn btn--ghost' : 'btn'}
                    onClick={() => onNavigate('contact')}
                  >
                    Respond to this note <ArrowIcon />
                  </button>
                  <a
                    href={`mailto:${PROFILE.email}?subject=${encodeURIComponent(`Reader note: ${activeArticle.title}`)}`}
                    className="btn btn--ghost"
                  >
                    Email Avinash <ArrowIcon />
                  </a>
                </div>
                <button
                  type="button"
                  className="font-mono text-xs uppercase tracking-wider underline"
                  style={{ color: 'var(--red)' }}
                  onClick={() => onSelectArticle(null)}
                >
                  ← Return to Journal
                </button>
              </div>
            </div>

            <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-6">
              <div className="card-paper" style={{ borderColor: 'var(--deep)' }}>
                <div className="label mb-4" style={{ color: 'var(--red)' }}>
                  ARTICLE NOTES
                </div>
                <dl className="space-y-3 text-sm">
                  <div className="pb-2.5 border-b" style={{ borderColor: 'var(--line)' }}>
                    <dt className="label opacity-65">Entry</dt>
                    <dd className="font-bold text-base mt-0.5" style={{ color: 'var(--deep)' }}>
                      {activeArticle.num} · {activeArticle.title}
                    </dd>
                  </div>
                  <div className="pb-2.5 border-b" style={{ borderColor: 'var(--line)' }}>
                    <dt className="label opacity-65">Section</dt>
                    <dd className="font-mono text-xs mt-0.5" style={{ color: 'var(--red)' }}>
                      {activeArticle.dateLabel}
                    </dd>
                  </div>
                  <div className="pb-2.5 border-b" style={{ borderColor: 'var(--line)' }}>
                    <dt className="label opacity-65">Reading time</dt>
                    <dd className="font-mono text-xs mt-0.5" style={{ color: 'var(--deep)' }}>
                      {activeArticle.readTime}
                    </dd>
                  </div>
                  <div>
                    <dt className="label opacity-65">Written by</dt>
                    <dd className="font-medium text-sm mt-0.5" style={{ color: 'var(--deep)' }}>
                      {PROFILE.ownerName} · {PROFILE.city}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="card-paper space-y-4">
                <div className="label" style={{ color: 'var(--red)' }}>
                  CONTINUE READING
                </div>
                {prev && (
                  <button
                    type="button"
                    onClick={() => onSelectArticle(prev.id)}
                    className="w-full text-left pb-3 border-b block group"
                    style={{ borderColor: 'var(--line)' }}
                  >
                    <span className="label block opacity-65" style={{ color: 'var(--deep)' }}>
                      ← Previous ({prev.num})
                    </span>
                    <span className="font-bold text-base group-hover:underline" style={{ color: 'var(--deep)' }}>
                      {prev.title}
                    </span>
                  </button>
                )}
                {next && (
                  <button
                    type="button"
                    onClick={() => onSelectArticle(next.id)}
                    className="w-full text-left pb-3 border-b block group"
                    style={{ borderColor: 'var(--line)' }}
                  >
                    <span className="label block opacity-65" style={{ color: 'var(--red)' }}>
                      Next ({next.num}) →
                    </span>
                    <span className="font-bold text-base group-hover:underline" style={{ color: 'var(--deep)' }}>
                      {next.title}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onSelectArticle(null)}
                  className="btn btn--ghost w-full justify-center"
                >
                  All 6 Journal Stories
                </button>
              </div>
            </aside>
          </div>
        </article>
      </div>
    );
  }

  return (
    <div className="page-wrap">
      <div className="page-hero">
        <div className="eyebrow label">FIELD NOTES &amp; ESSAYS · JAMMU</div>
        <h1 className="h2">
          The <em>Journal</em>
        </h1>
        <p className="page-lead">
          Six worlds, countless stories. Notes from the journey of building, exploring, creating and learning.
        </p>
      </div>

      {/* Featured Journal Article */}
      <div className="card-paper mb-12" style={{ borderColor: 'var(--deep)' }}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5">
            <div
              className="journal__thumb"
              style={{ aspectRatio: '16 / 10', background: emblemBg(featured.workArtKey) }}
            >
              <WorkEmblem artKey={featured.workArtKey} />
            </div>
          </div>
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center gap-3 label" style={{ color: 'var(--red)' }}>
              <span>{featured.num}</span>
              <span>·</span>
              <span>{featured.dateLabel}</span>
              <span>·</span>
              <span>{featured.readTime}</span>
            </div>
            <h2 className="font-extrabold text-3xl sm:text-4xl tracking-tight" style={{ color: 'var(--deep)' }}>
              {featured.title}
            </h2>
            <p className="font-serif italic text-2xl leading-snug" style={{ color: 'var(--red)' }}>
              &ldquo;{featured.excerpt}&rdquo;
            </p>
            <p className="text-base leading-relaxed" style={{ color: 'var(--ink)' }}>
              {featured.longDesc}
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <button type="button" className="btn" onClick={() => onNavigate('contact')}>
                Respond to this note <ArrowIcon />
              </button>
              <a
                href={`mailto:${PROFILE.email}?subject=${encodeURIComponent(`Reader note: ${featured.title}`)}`}
                className="btn btn--ghost"
              >
                Email Avinash <ArrowIcon />
              </a>
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => onSelectArticle(featured.id)}
              >
                Read full article <ArrowIcon />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Story Card Grid */}
      <div className="journal__grid">
        {JOURNAL_STORIES.map((story) => (
          <article
            key={story.id}
            className="card-paper journal__card"
            onClick={() => onSelectArticle(story.id)}
          >
            <div>
              <div className="journal__thumb" style={{ background: emblemBg(story.workArtKey) }}>
                <WorkEmblem artKey={story.workArtKey} />
              </div>
              <div
                className="flex items-center justify-between gap-2 mt-4 pb-3 border-b"
                style={{ borderColor: 'var(--line)' }}
              >
                <span className="label" style={{ color: 'var(--red)' }}>
                  {story.dateLabel}
                </span>
                <span className="font-mono text-xs uppercase" style={{ color: 'var(--deep)' }}>
                  {story.readTime}
                </span>
              </div>
              <h3 className="font-extrabold text-2xl tracking-tight mt-3" style={{ color: 'var(--deep)' }}>
                {story.title}
              </h3>
              <p className="text-sm mt-2 leading-relaxed" style={{ color: 'var(--ink)', opacity: 0.86 }}>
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
                  onSelectArticle(story.id);
                }}
                className="label text-left hover:underline"
                style={{ color: 'var(--red)' }}
              >
                {story.ctaLabel}
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};

export const AboutPage: FC<{ onNavigate: (route: PageRoute) => void }> = ({ onNavigate }) => (
  <div className="page-wrap">
    <div className="page-hero">
      <div className="eyebrow label">About · {PROFILE.ownerName}</div>
      <h1 className="h2">
        Not Made <em>to Fit In.</em>
      </h1>
      <p className="page-lead">
        I wasn&apos;t born with a roadmap. I just kept following the curiosity.
      </p>
    </div>

    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 mb-14 items-start">
      <div className="lg:col-span-7 space-y-5 text-lg leading-relaxed" style={{ color: 'var(--ink)' }}>
        <p className="font-semibold text-2xl leading-snug" style={{ color: 'var(--deep)' }}>
          I&apos;m {PROFILE.ownerName} — {PROFILE.age}, {PROFILE.role}, based in {PROFILE.address}. Online, you&apos;ll know me as Albatross.
        </p>
        <p>
          I build things, break things, question things and occasionally disappear into an idea for hours.
        </p>
        <p>
          I believe the internet should be more than recycled templates, predictable designs and the same ten ideas wearing different clothes.
        </p>
        <p>I like creating my own corner of it.</p>

        <div className="pt-6 mt-6 border-t space-y-5" style={{ borderColor: 'var(--line)' }}>
          <div className="label" style={{ color: 'var(--red)', fontWeight: 700, letterSpacing: '0.16em' }}>
            I BUILD. I EXPERIMENT. I REPEAT.
          </div>
          <p>
            From AI-powered systems to creative websites, from automation to visual storytelling, I&apos;m interested in everything that gives an idea the power to become reality.
          </p>
          <p>
            I don&apos;t wait until I know everything. I learn by doing, discover by experimenting and get better with every project.
          </p>
          <p>
            My work is a collection of curiosities, late-night experiments and things I refused to leave unfinished.
          </p>
          <p className="font-bold text-xl leading-snug" style={{ color: 'var(--deep)' }}>
            No fixed destination. No ordinary blueprint. Just forward.
          </p>
        </div>

        <div className="pt-4 flex flex-wrap gap-4">
          <button type="button" onClick={() => onNavigate('work')} className="btn">
            Explore the Archive <ArrowIcon />
          </button>
          <button type="button" onClick={() => onNavigate('contact')} className="btn btn--ghost">
            Work with me <ArrowIcon />
          </button>
        </div>
      </div>

      <div className="lg:col-span-5 space-y-6">
        <div className="card-paper">
          <div className="label mb-4" style={{ color: 'var(--red)' }}>
            THE FILE
          </div>
          <dl className="space-y-4 text-sm">
            <div className="pb-3 border-b" style={{ borderColor: 'var(--line)' }}>
              <dt className="label opacity-65">Name</dt>
              <dd className="font-bold text-lg mt-0.5" style={{ color: 'var(--deep)' }}>
                {PROFILE.ownerName}
              </dd>
            </div>
            <div className="pb-3 border-b" style={{ borderColor: 'var(--line)' }}>
              <dt className="label opacity-65">Age</dt>
              <dd className="font-bold text-lg mt-0.5" style={{ color: 'var(--deep)' }}>
                {PROFILE.age} yrs
              </dd>
            </div>
            <div className="pb-3 border-b" style={{ borderColor: 'var(--line)' }}>
              <dt className="label opacity-65">Role</dt>
              <dd className="font-bold text-base mt-0.5" style={{ color: 'var(--deep)' }}>
                {PROFILE.role}
              </dd>
            </div>
            <div className="pb-3 border-b" style={{ borderColor: 'var(--line)' }}>
              <dt className="label opacity-65">Known as</dt>
              <dd className="font-bold text-lg mt-0.5" style={{ color: 'var(--deep)' }}>
                Albatross
              </dd>
            </div>
            <div className="pb-3 border-b" style={{ borderColor: 'var(--line)' }}>
              <dt className="label opacity-65">Address</dt>
              <dd className="font-bold text-base mt-0.5" style={{ color: 'var(--deep)' }}>
                {PROFILE.address}
              </dd>
            </div>
            <div className="pb-3 border-b" style={{ borderColor: 'var(--line)' }}>
              <dt className="label opacity-65">WhatsApp &amp; Email</dt>
              <dd className="font-mono text-xs mt-1 space-y-1" style={{ color: 'var(--red)' }}>
                <div>
                  <a href={PROFILE.whatsappHref} target="_blank" rel="noreferrer" className="underline">
                    WhatsApp: {PROFILE.whatsapp}
                  </a>
                </div>
                <div>
                  <a href={`mailto:${PROFILE.email}`} className="underline">
                    {PROFILE.email}
                  </a>
                </div>
              </dd>
            </div>
            <div>
              <dt className="label opacity-65">Current obsession</dt>
              <dd className="font-medium text-base mt-0.5" style={{ color: 'var(--red)' }}>
                Making technology feel human.
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </div>

    {/* Where I work across J&K */}
    <div className="eyebrow label">Where I write &amp; build</div>
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {STUDIO_PLACES.map((place) => (
        <article key={place.code} className="card-paper flex flex-col justify-between gap-6">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="label" style={{ color: 'var(--red)' }}>
                {place.code}
              </span>
              <span className="font-mono text-xs px-2.5 py-1" style={{ background: 'var(--cream)', color: 'var(--deep)' }}>
                {place.status}
              </span>
            </div>
            <h2 className="font-extrabold text-3xl tracking-tight" style={{ color: 'var(--deep)' }}>
              {place.city}
            </h2>
            <p className="font-serif italic text-xl mt-1" style={{ color: 'var(--red)' }}>
              {place.neighborhood}
            </p>
            <p className="text-sm mt-4 leading-relaxed" style={{ color: 'var(--ink)' }}>
              {place.focus}
            </p>
          </div>
          <div className="pt-4 border-t grid grid-cols-2 gap-4 font-mono text-xs" style={{ borderColor: 'var(--line)' }}>
            <div>
              <span className="block opacity-65">DESK CADENCE</span>
              <strong className="text-base" style={{ color: 'var(--red)' }}>
                {place.rhythm}
              </strong>
            </div>
            <div>
              <span className="block opacity-65">MODE</span>
              <strong className="text-base" style={{ color: 'var(--deep)' }}>
                {place.cadence}
              </strong>
            </div>
          </div>
        </article>
      ))}
    </div>
  </div>
);

export const ContactPage: FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Story Commission');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = validateBriefForm({ name, email, topic, message });
    if (!res.valid) {
      setErrors(res.errors);
      return;
    }
    setErrors({});
    setSent(true);
  };

  return (
    <div className="page-wrap">
      <div className="page-hero">
        <div className="eyebrow label">Work With Me · {PROFILE.ownerName}</div>
        <h1 className="h2">
          Say <em>hello.</em>
        </h1>
        <p className="page-lead">
          {PROFILE.availability} across storytelling, bespoke web design, creative engineering, and collaborations from {PROFILE.address}.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-5">
          <div className="card-paper space-y-5">
            <div>
              <div className="label mb-1" style={{ color: 'var(--red)' }}>
                {PROFILE.role} · Age {PROFILE.age}
              </div>
              <p className="font-extrabold text-2xl" style={{ color: 'var(--deep)' }}>
                {PROFILE.ownerName}
              </p>
            </div>

            <div className="pt-4 border-t flex items-start gap-3" style={{ borderColor: 'var(--line)' }}>
              <MessageCircle className="w-5 h-5 mt-0.5 flex-shrink-0" style={{ color: 'var(--red)' }} />
              <div>
                <div className="label opacity-65">WhatsApp</div>
                <a
                  href={PROFILE.whatsappHref}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-base font-medium underline"
                  style={{ color: 'var(--deep)' }}
                >
                  +91 {PROFILE.whatsapp}
                </a>
              </div>
            </div>

            <div className="pt-4 border-t flex items-start gap-3" style={{ borderColor: 'var(--line)' }}>
              <Mail className="w-5 h-5 mt-0.5 flex-shrink-0" style={{ color: 'var(--red)' }} />
              <div>
                <div className="label opacity-65">Email</div>
                <a
                  href={`mailto:${PROFILE.email}`}
                  className="font-mono text-base font-medium underline"
                  style={{ color: 'var(--deep)' }}
                >
                  {PROFILE.email}
                </a>
              </div>
            </div>

            <div className="pt-4 border-t flex items-start gap-3" style={{ borderColor: 'var(--line)' }}>
              <MapPin className="w-5 h-5 mt-0.5 flex-shrink-0" style={{ color: 'var(--red)' }} />
              <div>
                <div className="label opacity-65">Address</div>
                <p className="font-medium text-base" style={{ color: 'var(--deep)' }}>
                  {PROFILE.address}
                </p>
                <p className="text-sm opacity-75 mt-1">
                  PIN {PROFILE.pincode} · Jammu &amp; Kashmir, India.
                </p>
              </div>
            </div>

            <div
              className="pt-4 border-t flex items-center gap-2 font-mono text-xs uppercase tracking-wider"
              style={{ borderColor: 'var(--line)', color: 'var(--deep)' }}
            >
              <Sparkles className="w-4 h-4 flex-shrink-0" style={{ color: 'var(--red)' }} />
              <span>{PROFILE.availability} · Replies within 24 hrs</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="card-paper">
            {sent ? (
              <div className="py-6">
                <div className="flex items-center gap-2 label" style={{ color: 'var(--red)' }}>
                  <Check className="w-4 h-4" /> Brief Logged
                </div>
                <h2 className="font-extrabold text-3xl mt-2" style={{ color: 'var(--deep)' }}>
                  On my desk, {name}.
                </h2>
                <p className="mt-3 text-base leading-relaxed" style={{ color: 'var(--ink)' }}>
                  Thank you for writing. I will reply directly to <strong>{email}</strong>, or you can open your email app to write straight to{' '}
                  <a href={`mailto:${PROFILE.email}`} className="underline" style={{ color: 'var(--red)' }}>
                    {PROFILE.email}
                  </a>
                  .
                </p>
                <div className="flex flex-wrap gap-3 mt-6">
                  <button
                    type="button"
                    onClick={() => {
                      setSent(false);
                      setMessage('');
                    }}
                    className="btn btn--ghost"
                  >
                    Send another note <ArrowIcon />
                  </button>
                  <a
                    href={`mailto:${PROFILE.email}?subject=${encodeURIComponent(`${topic} — ${name}`)}&body=${encodeURIComponent(message)}`}
                    className="btn"
                  >
                    Open in Mail <ArrowIcon />
                  </a>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="label block mb-1.5" style={{ color: 'var(--deep)' }}>
                      Your Name
                    </label>
                    <input
                      type="text"
                      className="editorial-input"
                      placeholder="Full name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                    {errors.name && (
                      <span className="font-mono text-xs mt-1 block" style={{ color: 'var(--red)' }}>
                        {errors.name}
                      </span>
                    )}
                  </div>
                  <div>
                    <label className="label block mb-1.5" style={{ color: 'var(--deep)' }}>
                      Your Email
                    </label>
                    <input
                      type="email"
                      className="editorial-input"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                    {errors.email && (
                      <span className="font-mono text-xs mt-1 block" style={{ color: 'var(--red)' }}>
                        {errors.email}
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <label className="label block mb-1.5" style={{ color: 'var(--deep)' }}>
                    Topic
                  </label>
                  <select className="editorial-input" value={topic} onChange={(e) => setTopic(e.target.value)}>
                    <option value="Story Commission">Story or Essay Commission</option>
                    <option value="Interactive Web Build">Interactive Web Build</option>
                    <option value="Creative Direction">Creative Direction &amp; Typography</option>
                    <option value="Just Saying Hello">Just Saying Hello</option>
                  </select>
                </div>

                <div>
                  <label className="label block mb-1.5" style={{ color: 'var(--deep)' }}>
                    Message
                  </label>
                  <textarea
                    rows={4}
                    className="editorial-input"
                    placeholder="Tell me about the story, idea, or timeline..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                  />
                  {errors.message && (
                    <span className="font-mono text-xs mt-1 block" style={{ color: 'var(--red)' }}>
                      {errors.message}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                  <button type="submit" className="btn">
                    Send note to {PROFILE.ownerName} <ArrowIcon />
                  </button>
                  <a
                    href={`mailto:${PROFILE.email}`}
                    className="font-mono text-xs uppercase tracking-wider underline"
                    style={{ color: 'var(--deep)' }}
                  >
                    or email {PROFILE.email}
                  </a>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export const LegalPage: FC = () => (
  <div className="page-wrap">
    <div className="page-hero">
      <div className="eyebrow label">Colophon &amp; Notes · {PROFILE.brandMark}</div>
      <h1 className="h2">
        Site <em>Colophon</em>
      </h1>
      <p className="page-lead">
        How this personal publication is set, built, and kept simple by {PROFILE.ownerName} in {PROFILE.address}.
      </p>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <article className="card-paper">
        <div className="label mb-2" style={{ color: 'var(--red)' }}>
          01 · Typography
        </div>
        <h2 className="font-extrabold text-2xl mb-3" style={{ color: 'var(--deep)' }}>
          Type &amp; Rhythm
        </h2>
        <p className="text-sm leading-relaxed" style={{ color: 'var(--ink)' }}>
          Display titles are set in Yatra One and Bricolage Grotesque, paired with Amita and Instrument Serif for personal lines and DM Mono for index notes.
        </p>
      </article>

      <article className="card-paper">
        <div className="label mb-2" style={{ color: 'var(--red)' }}>
          02 · Privacy
        </div>
        <h2 className="font-extrabold text-2xl mb-3" style={{ color: 'var(--deep)' }}>
          Zero Trackers
        </h2>
        <p className="text-sm leading-relaxed" style={{ color: 'var(--ink)' }}>
          No invasive analytics or third-party ad cookies run on this portfolio. Saved reading notes remain strictly in your local browser session.
        </p>
      </article>

      <article className="card-paper">
        <div className="label mb-2" style={{ color: 'var(--red)' }}>
          03 · Rights &amp; Contact
        </div>
        <h2 className="font-extrabold text-2xl mb-3" style={{ color: 'var(--deep)' }}>
          All Stories Reserved
        </h2>
        <p className="text-sm leading-relaxed" style={{ color: 'var(--ink)' }}>
          Original essays, images, and code © 2026 {PROFILE.ownerName}. For syndication or collaborations, write to{' '}
          <a href={`mailto:${PROFILE.email}`} className="underline" style={{ color: 'var(--red)' }}>
            {PROFILE.email}
          </a>
          .
        </p>
      </article>
    </div>
  </div>
);
