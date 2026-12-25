import { JOURNAL_STORIES, WORK_PIECES, type JournalEntry, type PageRoute } from '../data/portfolioData.ts';
import { findWorkDetail, type WorkDetailSlug } from '../data/workDetailsData.ts';

export interface SavedPiece {
  pieceId: string;
  copies: number;
}

export interface ReadingFolioSummary {
  savedCount: number;
  totalMinutes: number;
}

export interface BriefFormInput {
  name: string;
  email: string;
  topic: string;
  message: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export interface ParsedRouteLocation {
  route: PageRoute;
  articleId: string | null;
  workSlug: WorkDetailSlug | null;
}

export function addPieceToFolio(folio: SavedPiece[], pieceId: string, delta = 1): SavedPiece[] {
  const existing = folio.find((item) => item.pieceId === pieceId);
  if (!existing) {
    return delta > 0 ? [...folio, { pieceId, copies: 1 }] : folio;
  }
  const nextCount = existing.copies + delta;
  if (nextCount <= 0) {
    return folio.filter((item) => item.pieceId !== pieceId);
  }
  return folio.map((item) => (item.pieceId === pieceId ? { ...item, copies: 1 } : item));
}

export function removePieceFromFolio(folio: SavedPiece[], pieceId: string): SavedPiece[] {
  return folio.filter((item) => item.pieceId !== pieceId);
}

export function calculateReadingSummary(folio: SavedPiece[]): ReadingFolioSummary {
  let savedCount = 0;
  let totalMinutes = 0;

  const allItems = [...WORK_PIECES, ...JOURNAL_STORIES];
  for (const item of folio) {
    const piece = allItems.find((w) => w.id === item.pieceId);
    if (!piece || item.copies <= 0) continue;
    savedCount += 1;
    const mins = parseInt(piece.readTime, 10) || 5;
    totalMinutes += mins;
  }

  return { savedCount, totalMinutes };
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function validateBriefForm(input: BriefFormInput): ValidationResult {
  const errors: Record<string, string> = {};

  if (!input.name.trim() || input.name.trim().length < 2) {
    errors.name = 'Please enter your full name.';
  }
  if (!isValidEmail(input.email)) {
    errors.email = 'Please enter a valid email address.';
  }
  if (!input.message.trim() || input.message.trim().length < 10) {
    errors.message = 'Please share a note of at least 10 characters.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function computeHeroTypographyWidthRatio(charCount: number, viewportWidth: number): number {
  const safeWidth = Math.max(320, viewportWidth);
  const safeChars = Math.max(1, charCount);
  const horizontalPad = Math.max(40, Math.min(144, safeWidth * 0.084));
  const usableWidth = safeWidth - horizontalPad;
  const maxByChars = usableWidth / (safeChars * 0.56);
  return Math.max(28, Math.min(maxByChars, 178));
}

export function findJournalStory(idOrSlug: string | null | undefined): JournalEntry | null {
  if (!idOrSlug) return null;
  const normalized = idOrSlug.trim().toLowerCase();
  return (
    JOURNAL_STORIES.find(
      (story) => story.id.toLowerCase() === normalized || story.slug.toLowerCase() === normalized
    ) || null
  );
}

export function parseRouteHash(hash: string): { route: PageRoute; articleId: string | null; workSlug?: WorkDetailSlug | null } {
  const cleaned = hash.replace(/^#\/?/, '').trim().toLowerCase().replace(/\/+$/, '');
  if (!cleaned) return { route: 'home', articleId: null };
  if (cleaned === 'work') return { route: 'work', articleId: null };
  if (cleaned.startsWith('work/')) {
    const slug = cleaned.slice('work/'.length);
    const detail = findWorkDetail(slug);
    if (detail) {
      return { route: 'work-detail', articleId: null, workSlug: detail.slug };
    }
    return { route: 'work', articleId: null };
  }
  if (cleaned === 'about') return { route: 'about', articleId: null };
  if (cleaned === 'contact') return { route: 'contact', articleId: null };
  if (cleaned === 'legal' || cleaned === 'colophon') return { route: 'legal', articleId: null };
  if (cleaned === 'journal') return { route: 'journal', articleId: null };
  if (cleaned.startsWith('journal/')) {
    const slugOrId = cleaned.slice('journal/'.length);
    const match = findJournalStory(slugOrId);
    return { route: 'journal', articleId: match ? match.id : null };
  }
  return { route: 'home', articleId: null };
}

export function parseRouteLocation(pathname: string, hash: string): ParsedRouteLocation {
  const cleanPath = pathname.trim().toLowerCase().replace(/^\/+|\/+$/g, '');
  if (cleanPath.startsWith('work/')) {
    const slug = cleanPath.slice('work/'.length);
    const detail = findWorkDetail(slug);
    if (detail) {
      return { route: 'work-detail', articleId: null, workSlug: detail.slug };
    }
    return { route: 'work', articleId: null, workSlug: null };
  }
  if (cleanPath === 'work') {
    return { route: 'work', articleId: null, workSlug: null };
  }
  if (cleanPath === 'journal') {
    return { route: 'journal', articleId: null, workSlug: null };
  }
  if (cleanPath.startsWith('journal/')) {
    const slugOrId = cleanPath.slice('journal/'.length);
    const match = findJournalStory(slugOrId);
    return { route: 'journal', articleId: match ? match.id : null, workSlug: null };
  }
  if (cleanPath === 'about') return { route: 'about', articleId: null, workSlug: null };
  if (cleanPath === 'contact') return { route: 'contact', articleId: null, workSlug: null };
  if (cleanPath === 'legal' || cleanPath === 'colophon') {
    return { route: 'legal', articleId: null, workSlug: null };
  }

  const fromHash = parseRouteHash(hash);
  return {
    route: fromHash.route,
    articleId: fromHash.articleId,
    workSlug: fromHash.workSlug ?? null,
  };
}

export function getAdjacentJournalStories(storyId: string): {
  prev: JournalEntry | null;
  next: JournalEntry | null;
} {
  const idx = JOURNAL_STORIES.findIndex((story) => story.id === storyId);
  if (idx === -1) return { prev: null, next: null };
  return {
    prev: idx > 0 ? JOURNAL_STORIES[idx - 1] : null,
    next: idx < JOURNAL_STORIES.length - 1 ? JOURNAL_STORIES[idx + 1] : null,
  };
}

export function computeHeroGalleryIndex(
  autoStep: number,
  scrollY: number,
  galleryLength: number,
  stepPx = 140
): number {
  if (galleryLength <= 1) return 0;
  const safeScrollStep = Math.floor(Math.max(0, scrollY) / Math.max(40, stepPx));
  const raw = Math.floor(autoStep) + safeScrollStep;
  return ((raw % galleryLength) + galleryLength) % galleryLength;
}

