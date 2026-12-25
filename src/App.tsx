import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { AlignJustify, X } from 'lucide-react';
import { PROFILE, WORK_PIECES, type PageRoute } from './data/portfolioData.ts';
import {
  findWorkDetail,
  getWorkDetailPath,
  type WorkDetailSlug,
} from './data/workDetailsData.ts';
import {
  addPieceToFolio,
  findJournalStory,
  parseRouteLocation,
  removePieceFromFolio,
  type SavedPiece,
} from './utils/folioLogic.ts';
import { ArrowIcon, BrandLogo } from './components/BrandMark.tsx';
import { BurnerLoader } from './components/BurnerLoader.tsx';
import { HomePage } from './components/HomePage.tsx';

const WorkArchivePage = lazy(() =>
  import('./components/SecondaryPages.tsx').then((m) => ({ default: m.WorkArchivePage }))
);
const JournalPage = lazy(() =>
  import('./components/SecondaryPages.tsx').then((m) => ({ default: m.JournalPage }))
);
const AboutPage = lazy(() =>
  import('./components/SecondaryPages.tsx').then((m) => ({ default: m.AboutPage }))
);
const ContactPage = lazy(() =>
  import('./components/SecondaryPages.tsx').then((m) => ({ default: m.ContactPage }))
);
const LegalPage = lazy(() =>
  import('./components/SecondaryPages.tsx').then((m) => ({ default: m.LegalPage }))
);
const WorkDetailPage = lazy(() =>
  import('./components/WorkDetailPages.tsx').then((m) => ({ default: m.WorkDetailPage }))
);

const ROUTE_TITLES: Record<PageRoute, string> = {
  home: `${PROFILE.ownerName} — ${PROFILE.oneLiner}`,
  work: `Work Archive — ${PROFILE.ownerName}`,
  'work-detail': `Selected Work — ${PROFILE.ownerName}`,
  journal: `The Journal — ${PROFILE.ownerName}`,
  about: `About — ${PROFILE.ownerName}`,
  contact: `Work With Me — ${PROFILE.ownerName}`,
  legal: `Colophon — ${PROFILE.ownerName}`,
};

const readInitialLocation = () =>
  parseRouteLocation(window.location.pathname, window.location.hash);

export default function App() {
  const [route, setRoute] = useState<PageRoute>(() => readInitialLocation().route);
  const [selectedPieceId, setSelectedPieceId] = useState<string | null>(WORK_PIECES[0].id);
  const [selectedWorkSlug, setSelectedWorkSlug] = useState<WorkDetailSlug>(
    () => readInitialLocation().workSlug || 'personal-archive'
  );
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(
    () => readInitialLocation().articleId
  );
  const [folio, setFolio] = useState<SavedPiece[]>([
    { pieceId: 'personal-archive', copies: 1 },
    { pieceId: 'digital-lab', copies: 1 },
  ]);
  const [loaderDone, setLoaderDone] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') === '1' || readInitialLocation().route !== 'home';
  });
  const [introPlayed, setIntroPlayed] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') === '1' || readInitialLocation().route !== 'home';
  });
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [navSolid, setNavSolid] = useState(false);

  const grainRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (grainRef.current) {
      const c = document.createElement('canvas');
      c.width = c.height = 180;
      const x = c.getContext('2d');
      if (x) {
        const img = x.createImageData(180, 180);
        for (let i = 0; i < img.data.length; i += 4) {
          const v = 120 + Math.random() * 135;
          img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
          img.data[i + 3] = 255;
        }
        x.putImageData(img, 0, 0);
        grainRef.current.style.backgroundImage = `url(${c.toDataURL()})`;
      }
    }

    const onScroll = () => setNavSolid(window.scrollY > 30);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    const cur = cursorRef.current;
    const cState = { x: -40, y: -40, tx: -40, ty: -40 };
    let curRaf = 0;
    const tickCursor = () => {
      cState.x += (cState.tx - cState.x) * (RM ? 1 : 0.36);
      cState.y += (cState.ty - cState.y) * (RM ? 1 : 0.36);
      if (cur) cur.style.transform = `translate3d(${cState.x.toFixed(1)}px,${cState.y.toFixed(1)}px,0)`;
      if (Math.abs(cState.tx - cState.x) > 0.25 || Math.abs(cState.ty - cState.y) > 0.25) {
        curRaf = requestAnimationFrame(tickCursor);
      } else {
        curRaf = 0;
      }
    };
    const onPtrMove = (e: PointerEvent) => {
      cState.tx = e.clientX;
      cState.ty = e.clientY;
      if (!curRaf) curRaf = requestAnimationFrame(tickCursor);
    };
    const onPtrOver = (e: PointerEvent) => {
      if (!cur) return;
      const target = e.target as HTMLElement | null;
      const isInteractive = Boolean(
        target?.closest('a, button, .work, .journal__card, .hero__word, .hero__word-pair')
      );
      cur.classList.toggle('is-big', isInteractive);
    };
    window.addEventListener('pointermove', onPtrMove, { passive: true });
    window.addEventListener('pointerover', onPtrOver, { passive: true });

    const onLocationSync = () => {
      const parsed = parseRouteLocation(window.location.pathname, window.location.hash);
      setRoute(parsed.route);
      setSelectedArticleId(parsed.articleId);
      if (parsed.workSlug) {
        setSelectedWorkSlug(parsed.workSlug);
        const pieceMatch = WORK_PIECES.find((w) => findWorkDetail(w.id)?.slug === parsed.workSlug);
        if (pieceMatch) setSelectedPieceId(pieceMatch.id);
      }
      if (parsed.route !== 'home') {
        setIntroPlayed(true);
        setLoaderDone(true);
      }
      window.setTimeout(() => {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }, 20);
    };
    window.addEventListener('hashchange', onLocationSync);
    window.addEventListener('popstate', onLocationSync);

    return () => {
      cancelAnimationFrame(curRaf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointermove', onPtrMove);
      window.removeEventListener('pointerover', onPtrOver);
      window.removeEventListener('hashchange', onLocationSync);
      window.removeEventListener('popstate', onLocationSync);
    };
  }, []);

  useEffect(() => {
    document.documentElement.style.overflow = loaderDone ? '' : 'hidden';
    return () => {
      document.documentElement.style.overflow = '';
    };
  }, [loaderDone]);

  useEffect(() => {
    let title = ROUTE_TITLES[route];
    let description =
      `${PROFILE.ownerName} (${PROFILE.age}) — ${PROFILE.role} based in ${PROFILE.address}.`;

    if (route === 'work-detail') {
      const detail = findWorkDetail(selectedWorkSlug);
      if (detail) {
        title = `${detail.pageTitle} — ${PROFILE.ownerName}`;
        description = detail.metaDescription;
      }
    } else if (route === 'journal' && selectedArticleId) {
      const article = findJournalStory(selectedArticleId);
      if (article) {
        title = `${article.title} — The Journal — ${PROFILE.ownerName}`;
        description = article.desc;
      }
    }

    document.title = title;
    const descEl = document.querySelector('meta[name="description"]');
    if (descEl) descEl.setAttribute('content', description);
    const ogTitleEl = document.querySelector('meta[property="og:title"]');
    if (ogTitleEl) ogTitleEl.setAttribute('content', title);
    const ogDescEl = document.querySelector('meta[property="og:description"]');
    if (ogDescEl) ogDescEl.setAttribute('content', description);
  }, [route, selectedArticleId, selectedWorkSlug]);

  useEffect(() => {
    const onBtnEnter = (e: PointerEvent) => {
      const btn = (e.target as HTMLElement | null)?.closest('.btn') as HTMLElement | null;
      if (!btn) return;
      const r = btn.getBoundingClientRect();
      btn.style.setProperty('--mx', e.clientX - r.left + 'px');
      btn.style.setProperty('--my', e.clientY - r.top + 'px');
    };
    window.addEventListener('pointerover', onBtnEnter, { passive: true });
    return () => window.removeEventListener('pointerover', onBtnEnter);
  }, []);

  const navigate = useCallback((nextRoute: PageRoute, sectionHash?: string) => {
    setMobileDrawerOpen(false);
    setRoute(nextRoute);
    if (nextRoute === 'journal') {
      setSelectedArticleId(null);
    }
    if (nextRoute !== 'home') {
      setIntroPlayed(true);
    }

    const targetUrl =
      nextRoute === 'home'
        ? `/${window.location.search}`
        : `/${window.location.search}#/${nextRoute === 'work-detail' ? 'work' : nextRoute}`;
    if (window.location.pathname + window.location.search + window.location.hash !== targetUrl) {
      window.history.pushState(null, '', targetUrl);
    }

    window.setTimeout(() => {
      if (nextRoute === 'home' && sectionHash) {
        const target = document.getElementById(sectionHash);
        if (target) {
          const navH = (document.querySelector('.nav') as HTMLElement | null)?.offsetHeight || 72;
          const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - navH);
          window.scrollTo({ top, behavior: 'smooth' });
          return;
        }
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    }, 40);
  }, []);

  const handleOpenWorkDetail = useCallback((slugOrId: string) => {
    const detail = findWorkDetail(slugOrId);
    if (!detail) return;
    setMobileDrawerOpen(false);
    setIntroPlayed(true);
    setLoaderDone(true);
    setSelectedWorkSlug(detail.slug);
    const matchingPiece = WORK_PIECES.find((w) => findWorkDetail(w.id)?.slug === detail.slug);
    if (matchingPiece) setSelectedPieceId(matchingPiece.id);
    setRoute('work-detail');

    const nextUrl = `${getWorkDetailPath(detail.slug)}${window.location.search}`;
    if (window.location.pathname + window.location.search !== nextUrl) {
      window.history.pushState(null, '', nextUrl);
    }

    window.setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }, 30);
  }, []);

  const handleSelectArticle = useCallback((articleId: string | null) => {
    setMobileDrawerOpen(false);
    setRoute('journal');
    setIntroPlayed(true);
    setLoaderDone(true);

    const story = findJournalStory(articleId);
    setSelectedArticleId(story ? story.id : null);

    const nextUrl = `/${window.location.search}${story ? `#/journal/${story.slug}` : '#/journal'}`;
    if (window.location.pathname + window.location.search + window.location.hash !== nextUrl) {
      window.history.pushState(null, '', nextUrl);
    }

    window.setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }, 30);
  }, []);

  const handleSelectPiece = useCallback(
    (pieceId: string, targetRoute: PageRoute = 'work-detail') => {
      if (targetRoute === 'journal') {
        handleSelectArticle(pieceId);
        return;
      }
      if (targetRoute === 'work-detail') {
        handleOpenWorkDetail(pieceId);
        return;
      }
      setSelectedPieceId(pieceId);
      navigate(targetRoute);
    },
    [handleOpenWorkDetail, handleSelectArticle, navigate]
  );

  const handleToggleSave = useCallback((pieceId: string) => {
    setFolio((prev) =>
      prev.some((item) => item.pieceId === pieceId)
        ? removePieceFromFolio(prev, pieceId)
        : addPieceToFolio(prev, pieceId, 1)
    );
  }, []);

  const handleRemoveSaved = useCallback((pieceId: string) => {
    setFolio((prev) => removePieceFromFolio(prev, pieceId));
  }, []);

  const handleIntroComplete = useCallback(() => {
    setIntroPlayed(true);
  }, []);

  const handleLoaderFinish = useCallback(() => {
    setLoaderDone(true);
  }, []);

  return (
    <>
      <div ref={grainRef} className="grain" aria-hidden="true" />
      <div ref={cursorRef} className="cursor" aria-hidden="true" />

      {!loaderDone && <BurnerLoader onFinish={handleLoaderFinish} />}

      {/* ══ navbar ══ */}
      <header className={`nav ${navSolid ? 'is-solid' : ''}`}>
        <button type="button" onClick={() => navigate('home')} aria-label="Avinash Pandit home">
          <BrandLogo asVideo />
        </button>

        <nav className="nav__links" aria-label="Primary">
          <button
            type="button"
            className={route === 'work' || route === 'work-detail' ? 'is-active' : ''}
            onClick={() => navigate('work')}
          >
            Work
          </button>
          <button
            type="button"
            className={route === 'journal' ? 'is-active' : ''}
            onClick={() => navigate('journal')}
          >
            Journal
          </button>
          <button
            type="button"
            className={route === 'about' ? 'is-active' : ''}
            onClick={() => navigate('about')}
          >
            About
          </button>
          <button type="button" onClick={() => navigate('home', 'voices')}>
            Voices
          </button>
          <button
            type="button"
            className={route === 'contact' ? 'is-active' : ''}
            onClick={() => navigate('contact')}
          >
            Contact
          </button>
        </nav>

        <div className="nav__actions">
          <button type="button" className="btn btn--video" onClick={() => navigate('work')}>
            <video
              className="btn__video"
              src="/assets/aistudio/download_0652af2c.mp4"
              autoPlay
              loop
              muted
              playsInline
              preload="auto"
              aria-hidden="true"
            />
            <span className="btn__label">See the work</span> <ArrowIcon />
          </button>
          <button
            type="button"
            className="nav__drawer-btn"
            aria-label={mobileDrawerOpen ? 'Close navigation drawer' : 'Open navigation drawer'}
            onClick={() => setMobileDrawerOpen((v) => !v)}
          >
            {mobileDrawerOpen ? <X className="w-5 h-5" /> : <AlignJustify className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileDrawerOpen && (
        <div className="mobile-drawer" role="dialog" aria-modal="true" aria-label="Mobile Navigation">
          <div className="mobile-drawer__head">
            <button type="button" onClick={() => navigate('home')} aria-label="Avinash Pandit home">
              <BrandLogo />
            </button>
            <button
              type="button"
              className="nav__drawer-btn"
              style={{ display: 'inline-flex' }}
              aria-label="Close drawer"
              onClick={() => setMobileDrawerOpen(false)}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="mobile-drawer__links">
            {(
              [
                ['home', 'Home', '01'],
                ['work', 'Selected Work', '02'],
                ['journal', 'The Journal', '03'],
                ['about', 'About Me', '04'],
                ['contact', 'Work With Me', '05'],
                ['legal', 'Colophon', '06'],
              ] as Array<[PageRoute, string, string]>
            ).map(([r, labelText, num]) => (
              <button
                key={r}
                type="button"
                className={`mobile-drawer__link ${
                  route === r || (r === 'work' && route === 'work-detail') ? 'is-active' : ''
                }`}
                onClick={() => navigate(r)}
              >
                <span>{labelText}</span>
                <span className="label">{num}</span>
              </button>
            ))}
          </div>

          <div className="font-mono text-xs uppercase tracking-wider space-y-1" style={{ color: 'var(--deep)' }}>
            <div>{PROFILE.ownerName} · {PROFILE.age} yrs · {PROFILE.role}</div>
            <div>WhatsApp: {PROFILE.whatsapp}</div>
            <div>{PROFILE.email}</div>
            <div>{PROFILE.address}</div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main>
        {route === 'home' ? (
          <HomePage
            onNavigate={navigate}
            onSelectPiece={handleSelectPiece}
            skipIntro={introPlayed}
            onIntroComplete={handleIntroComplete}
          />
        ) : (
          <Suspense fallback={<div className="page-wrap" aria-busy="true" />}>
            {route === 'work' && (
              <WorkArchivePage
                folio={folio}
                selectedPieceId={selectedPieceId}
                onToggleSave={handleToggleSave}
                onRemoveSaved={handleRemoveSaved}
                onNavigate={navigate}
                onOpenDetail={handleOpenWorkDetail}
              />
            )}
            {route === 'work-detail' && (
              <WorkDetailPage
                slug={selectedWorkSlug}
                onSelectWork={handleOpenWorkDetail}
                onBackToSelectedWork={() => navigate('home', 'work')}
                onNavigate={navigate}
                onSelectArticle={handleSelectArticle}
              />
            )}
            {route === 'journal' && (
              <JournalPage
                selectedArticleId={selectedArticleId}
                onSelectArticle={handleSelectArticle}
                onNavigate={navigate}
              />
            )}
            {route === 'about' && <AboutPage onNavigate={navigate} />}
            {route === 'contact' && <ContactPage />}
            {route === 'legal' && <LegalPage />}
          </Suspense>
        )}
      </main>

      {/* ══ footer ══ */}
      <footer className="foot">
        <div className="foot__grid">
          <div>
            <p>
              {PROFILE.role} &amp; storyteller — {PROFILE.ownerName} ({PROFILE.age}) in {PROFILE.address}.
            </p>
          </div>
          <div>
            <h4>Pages</h4>
            <ul>
              <li>
                <button type="button" onClick={() => navigate('home')}>
                  Home
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('work')}>
                  Selected Work
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('journal')}>
                  Journal
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('about')}>
                  About
                </button>
              </li>
            </ul>
          </div>
          <div>
            <h4>Links</h4>
            <ul>
              {PROFILE.socials.map((social) => (
                <li key={social.label}>
                  {social.href.startsWith('#') ? (
                    <button type="button" onClick={() => navigate('home', 'journal')}>
                      {social.label}
                    </button>
                  ) : (
                    <a href={social.href} target="_blank" rel="noreferrer">
                      {social.label}
                    </a>
                  )}
                </li>
              ))}
              <li>
                <button type="button" onClick={() => navigate('legal')}>
                  Colophon
                </button>
              </li>
            </ul>
          </div>
          <div>
            <h4>Where I am</h4>
            <ul>
              <li>{PROFILE.ownerName} ({PROFILE.age})</li>
              <li>
                <a href={PROFILE.whatsappHref} target="_blank" rel="noreferrer">
                  WhatsApp: {PROFILE.whatsapp}
                </a>
              </li>
              <li>
                <a href={`mailto:${PROFILE.email}`}>{PROFILE.email}</a>
              </li>
              <li>{PROFILE.address}</li>
              <li>
                <button type="button" onClick={() => navigate('contact')}>
                  Work with me
                </button>
              </li>
            </ul>
          </div>
        </div>
        <div className="foot__big" aria-hidden="true">
          Avinash Pandit<span>.</span>
        </div>
        <div className="foot__legal">
          <span>© 2026 {PROFILE.ownerName}</span>
          <span>{PROFILE.colophon}</span>
          <span>{PROFILE.availability}</span>
        </div>
      </footer>
    </>
  );
}
