import assert from 'node:assert/strict';
import test from 'node:test';
import { JOURNAL_STORIES } from '../data/portfolioData.ts';
import { getHeroItemKinds, HERO_PROP_KINDS } from '../webgl/ambientScene.ts';
import {
  getNorthernKings3DKinds,
  NORTHERN_KINGS_3D_KINDS,
  NORTHERN_KINGS_UNIFORM_SCALE,
} from '../webgl/northernKingsScene.ts';
import {
  findWorkDetail,
  getAdjacentWorkDetails,
  getNorthernKingsCollections,
  getWorkDetailPath,
  NORTHERN_KINGS_3D_CATALOG,
  WORK_DETAIL_CHAPTERS,
  WORK_SOCIAL_CONFIG,
} from '../data/workDetailsData.ts';
import {
  CLAUDE_SKILLS_VAULT,
  REQUIRED_YOUTUBE_CHANNELS,
} from '../data/claudeSkillsData.ts';
import {
  buildSkillDownloadPayload,
  buildTerminalLines,
  createInitialChannelStates,
  evaluateSubscriptionMap,
} from './skillsGateLogic.ts';
import {
  addPieceToFolio,
  calculateReadingSummary,
  computeHeroGalleryIndex,
  computeHeroTypographyWidthRatio,
  findJournalStory,
  getAdjacentJournalStories,
  isValidEmail,
  parseRouteHash,
  parseRouteLocation,
  removePieceFromFolio,
  validateBriefForm,
} from './folioLogic.ts';

test('folio operations add and remove unique work pieces cleanly', () => {
  let folio = addPieceToFolio([], 'personal-archive');
  assert.deepEqual(folio, [{ pieceId: 'personal-archive', copies: 1 }]);

  // Adding same piece keeps unique bookmark entry
  folio = addPieceToFolio(folio, 'personal-archive');
  assert.equal(folio.length, 1);

  folio = addPieceToFolio(folio, 'northern-kings');
  assert.equal(folio.length, 2);

  folio = removePieceFromFolio(folio, 'personal-archive');
  assert.deepEqual(folio, [{ pieceId: 'northern-kings', copies: 1 }]);
});

test('reading summary calculates saved count and combined reading time', () => {
  const empty = calculateReadingSummary([]);
  assert.equal(empty.savedCount, 0);
  assert.equal(empty.totalMinutes, 0);

  const summary = calculateReadingSummary([
    { pieceId: 'personal-archive', copies: 1 },
    { pieceId: 'digital-lab', copies: 1 },
    { pieceId: 'journal-personal-archive', copies: 1 },
    { pieceId: 'journal-digital-lab', copies: 1 },
  ]);
  assert.equal(summary.savedCount, 4);
  assert.equal(summary.totalMinutes, 18);
});

test('email and brief form validation catch missing or invalid inputs', () => {
  assert.equal(isValidEmail('avishar7051@gmail.com'), true);
  assert.equal(isValidEmail('not-an-email'), false);

  const bad = validateBriefForm({
    name: 'A',
    email: 'invalid',
    topic: 'Editorial Essay',
    message: 'Too short',
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.name);
  assert.ok(bad.errors.email);
  assert.ok(bad.errors.message);

  const good = validateBriefForm({
    name: 'Avinash Pandit',
    email: 'avishar7051@gmail.com',
    topic: 'Writing & Creative Build',
    message: 'Would love to collaborate on an editorial feature from Jammu.',
  });
  assert.equal(good.valid, true);
});

test('hero font size scales safely across desktop and mobile viewports', () => {
  const desktopSize = computeHeroTypographyWidthRatio(14, 1440);
  assert.ok(desktopSize >= 140 && desktopSize <= 178);

  const mobileWordSize = computeHeroTypographyWidthRatio(7, 390);
  assert.ok(mobileWordSize >= 60 && mobileWordSize <= 96);
});

test('journal stories contain all six numbered themes and resolve routes cleanly', () => {
  assert.equal(JOURNAL_STORIES.length, 6);
  assert.deepEqual(
    JOURNAL_STORIES.map((s) => s.num),
    ['01', '02', '03', '04', '05', '06']
  );

  for (const story of JOURNAL_STORIES) {
    assert.ok(story.openingParagraph.length > 40);
    assert.ok(story.sections.length >= 2);
    assert.equal(findJournalStory(story.slug)?.id, story.id);
    assert.equal(findJournalStory(story.id)?.slug, story.slug);
    assert.deepEqual(parseRouteHash(`#/journal/${story.slug}`), {
      route: 'journal',
      articleId: story.id,
    });
  }

  assert.deepEqual(parseRouteHash('#/journal'), { route: 'journal', articleId: null });
  const adjFirst = getAdjacentJournalStories(JOURNAL_STORIES[0].id);
  assert.equal(adjFirst.prev, null);
  assert.equal(adjFirst.next?.id, JOURNAL_STORIES[1].id);
});

test('hero orbiting scene contains only the 10 requested 3D creative/tech items', () => {
  const expected = [
    'camera',
    'youtube',
    'instagram',
    'facebook',
    'chatgpt',
    'claude',
    'vscode',
    'blender',
    'android',
    'laptop',
  ];
  assert.deepEqual([...HERO_PROP_KINDS], expected);
  const actual = getHeroItemKinds();
  assert.equal(actual.length, 10);
  for (const reqKind of expected) {
    assert.ok(actual.includes(reqKind as (typeof HERO_PROP_KINDS)[number]), `Missing ${reqKind}`);
  }
});

test('all six Selected Work detail routes resolve cleanly from pathname and hash', () => {
  const expectedSlugs = [
    'personal-archive',
    'invincible-avinash',
    'northern-kings',
    'farmhouse-experiences',
    'digital-lab',
    'markets-trading',
  ] as const;

  assert.equal(WORK_DETAIL_CHAPTERS.length, 6);
  for (const slug of expectedSlugs) {
    const path = getWorkDetailPath(slug);
    assert.equal(path, `/work/${slug}`);
    assert.equal(findWorkDetail(slug)?.slug, slug);
    assert.deepEqual(parseRouteLocation(path, ''), {
      route: 'work-detail',
      articleId: null,
      workSlug: slug,
    });
    assert.deepEqual(parseRouteLocation('/', `#/work/${slug}`), {
      route: 'work-detail',
      articleId: null,
      workSlug: slug,
    });
  }

  // Piece alias 'markets-and-trading' resolves cleanly to 'markets-trading'
  assert.equal(findWorkDetail('markets-and-trading')?.slug, 'markets-trading');
  assert.equal(WORK_SOCIAL_CONFIG.northernKingsStoreUrl, 'https://www.northernkings.in');
  assert.equal(WORK_SOCIAL_CONFIG.personalArchive.length, 3);
  assert.equal(WORK_SOCIAL_CONFIG.invincibleAvinash.length, 2);
  assert.equal(WORK_SOCIAL_CONFIG.personalArchive[0].url, 'https://www.instagram.com/im.avish/');
  assert.equal(WORK_SOCIAL_CONFIG.invincibleAvinash[1].url, 'https://www.instagram.com/invincibleavinash/');

  const adj = getAdjacentWorkDetails('personal-archive');
  assert.equal(adj.prev, null);
  assert.equal(adj.next?.slug, 'invincible-avinash');
});

test('Digital Lab Claude skills gate enforces all 3 YouTube channel subscriptions and builds terminal guides', () => {
  assert.equal(REQUIRED_YOUTUBE_CHANNELS.length, 3);
  assert.deepEqual(
    REQUIRED_YOUTUBE_CHANNELS.map((c) => c.handle),
    ['@echoesofempire-avi', '@imavinashpandit', '@InvincibleAvinash']
  );
  assert.equal(CLAUDE_SKILLS_VAULT.length, 9);

  // Initial state stays strictly locked
  const initial = createInitialChannelStates();
  const initialSummary = evaluateSubscriptionMap(initial);
  assert.equal(initialSummary.allSubscribed, false);
  assert.equal(initialSummary.subscribedCount, 0);

  // Partial 2/3 subscriptions stay locked
  const partial = initial.map((ch) =>
    ch.id === 'gaming' ? ch : { ...ch, status: 'subscribed' as const }
  );
  const partialSummary = evaluateSubscriptionMap(partial);
  assert.equal(partialSummary.allSubscribed, false);
  assert.equal(partialSummary.subscribedCount, 2);
  assert.deepEqual(partialSummary.missingChannelNames, ['Invincible Avinash']);

  // Only all 3 subscribed unlocks downloads
  const allVerified = initial.map((ch) => ({ ...ch, status: 'subscribed' as const }));
  const unlockedSummary = evaluateSubscriptionMap(allVerified);
  assert.equal(unlockedSummary.allSubscribed, true);
  assert.equal(unlockedSummary.subscribedCount, 3);

  // Download payload strictly fail-closed when locked
  const skill = CLAUDE_SKILLS_VAULT[0];
  assert.equal(buildSkillDownloadPayload(skill, false).allowed, false);
  assert.equal(buildSkillDownloadPayload(skill, false).content, '');

  const allowedPayload = buildSkillDownloadPayload(skill, true);
  assert.equal(allowedPayload.allowed, true);
  assert.equal(allowedPayload.filename, `${skill.slug}-SKILL.md`);
  assert.ok(allowedPayload.content.includes('name: ' + skill.slug));

  // Terminal install commands target exact slug across all 3 modes
  for (const mode of ['project', 'global', 'desktop'] as const) {
    const lines = buildTerminalLines(skill, mode);
    assert.ok(lines.some((l) => l.kind === 'command' && l.text.includes(skill.slug)));
    assert.ok(lines.some((l) => l.kind === 'success'));
  }
});

test('Northern Kings features strictly 2 collections and 5 uniform-size 3D product props', () => {
  const collections = getNorthernKingsCollections();
  assert.equal(collections.length, 2);
  assert.equal(collections[0].title, 'THE URBAN CODE');
  assert.equal(collections[0].subtitle, 'Lifestyle & Everyday');
  assert.equal(collections[0].products.length, 5);
  assert.equal(collections[1].title, 'THE WILD FRONTIER');
  assert.equal(collections[1].subtitle, 'Outdoor & Adventure');
  assert.equal(collections[1].products.length, 6);

  // Verify every collection gallery uses clean local product photos and valid product indices
  for (const col of collections) {
    assert.ok(col.gallery.length >= 4);
    for (const prod of col.products) {
      assert.ok(prod.galleryIndex >= 0 && prod.galleryIndex < col.gallery.length);
    }
    for (const frame of col.gallery) {
      assert.ok(frame.src.startsWith('/assets/aistudio/'));
      assert.ok(!frame.src.includes('urban2_cfa8b768'));
    }
  }

  // Strictly 5 Northern Kings 3D elements at uniform scale
  assert.equal(NORTHERN_KINGS_3D_KINDS.length, 5);
  assert.deepEqual(getNorthernKings3DKinds(), [...NORTHERN_KINGS_3D_KINDS]);
  assert.equal(NORTHERN_KINGS_3D_CATALOG.length, 5);
  assert.ok(NORTHERN_KINGS_UNIFORM_SCALE > 0.7 && NORTHERN_KINGS_UNIFORM_SCALE < 1.1);
});

test('HeroShowcaseMedia gallery math combines auto rotation and scroll-switch steps cleanly', () => {
  assert.equal(computeHeroGalleryIndex(0, 0, 1), 0);
  assert.equal(computeHeroGalleryIndex(5, 420, 1), 0);

  // Auto cycling wraps cleanly across gallery length
  assert.equal(computeHeroGalleryIndex(0, 0, 8), 0);
  assert.equal(computeHeroGalleryIndex(3, 0, 8), 3);
  assert.equal(computeHeroGalleryIndex(8, 0, 8), 0);

  // Scroll buckets step every 140px smoothly and combine cleanly with auto step
  assert.equal(computeHeroGalleryIndex(0, 139, 8, 140), 0);
  assert.equal(computeHeroGalleryIndex(0, 140, 8, 140), 1);
  assert.equal(computeHeroGalleryIndex(0, 285, 8, 140), 2);
  assert.equal(computeHeroGalleryIndex(2, 285, 8, 140), 4);

  // Northern Kings chapter exposes clean curated hero gallery covering both collections
  const nk = findWorkDetail('northern-kings');
  assert.ok(nk?.heroGallery && nk.heroGallery.length >= 6);
  for (const frame of nk.heroGallery) {
    assert.ok(frame.src.startsWith('/assets/aistudio/'));
    assert.ok(!frame.src.includes('urban2_cfa8b768'));
    assert.ok(frame.label.length > 3);
  }
});

import {
  buildEntitlementSet,
  isSafeSignedUrl,
  isValidVaultItemId,
  mapPublicCatalogRows,
  sanitizeStorageObjectPath,
  validateCustomerAuthInput,
} from './supabaseVaultLogic.ts';

test('Supabase vault helpers strictly validate item IDs, sanitize storage paths, and verify signed URLs', () => {
  // Item ID checks
  assert.equal(isValidVaultItemId('video-editing-bundle'), true);
  assert.equal(isValidVaultItemId('course_01'), true);
  assert.equal(isValidVaultItemId('../secret'), false);
  assert.equal(isValidVaultItemId('a'), false);
  assert.equal(isValidVaultItemId('item with spaces'), false);

  // Storage object path confinement blocks traversal & absolute/scheme paths
  assert.equal(sanitizeStorageObjectPath('courses/guide-01.pdf'), 'courses/guide-01.pdf');
  assert.equal(sanitizeStorageObjectPath('guide.pdf'), 'guide.pdf');
  assert.equal(sanitizeStorageObjectPath('../etc/passwd'), null);
  assert.equal(sanitizeStorageObjectPath('courses/../../secret.pdf'), null);
  assert.equal(sanitizeStorageObjectPath('/absolute/path.pdf'), null);
  assert.equal(sanitizeStorageObjectPath('courses\\windows\\file.pdf'), null);
  assert.equal(sanitizeStorageObjectPath('https://evil.example/file.pdf'), null);
  assert.equal(sanitizeStorageObjectPath('courses/bad\0.pdf'), null);

  // Signed URL origin check strictly allows expected Supabase HTTPS storage URLs
  const origin = 'https://vgwiohgbwtgumatsqozt.supabase.co';
  assert.equal(
    isSafeSignedUrl(`${origin}/storage/v1/object/sign/digital-lab-paid/guide.pdf?token=abc`, origin),
    true
  );
  assert.equal(
    isSafeSignedUrl('http://vgwiohgbwtgumatsqozt.supabase.co/storage/v1/object/sign/x', origin),
    false
  );
  assert.equal(
    isSafeSignedUrl('https://evil.example/storage/v1/object/sign/x', origin),
    false
  );
  assert.equal(isSafeSignedUrl('javascript:alert(1)', origin), false);

  // Entitlement set includes only active valid items
  const unlocked = buildEntitlementSet([
    { item_id: 'pdf-guide-1', status: 'active' },
    { item_id: 'pdf-guide-2', status: 'revoked' },
    { item_id: '../bad', status: 'active' },
  ]);
  assert.equal(unlocked.has('pdf-guide-1'), true);
  assert.equal(unlocked.has('pdf-guide-2'), false);
  assert.equal(unlocked.size, 1);

  // Public catalog mapper drops inactive rows & preserves sort order without exposing storage_path
  const catalog = mapPublicCatalogRows([
    {
      id: 'b-second',
      slug: 'b-second',
      title: 'Second',
      category: 'Course',
      summary: 'Summary B',
      price_inr: 499,
      preview_notes: null,
      is_active: true,
      sort_order: 2,
    },
    {
      id: 'hidden-item',
      slug: 'hidden',
      title: 'Hidden',
      category: 'PDF',
      summary: 'Hidden',
      price_inr: 199,
      preview_notes: null,
      is_active: false,
      sort_order: 0,
    },
    {
      id: 'a-first',
      slug: 'a-first',
      title: 'First',
      category: 'PDF',
      summary: 'Summary A',
      price_inr: 299,
      preview_notes: '42 pages',
      is_active: true,
      sort_order: 1,
    },
  ]);
  assert.deepEqual(
    catalog.map((c) => c.id),
    ['a-first', 'b-second']
  );

  // Customer auth input validation
  assert.notEqual(validateCustomerAuthInput('bad-email', 'password123', 'signin'), null);
  assert.notEqual(validateCustomerAuthInput('user@example.com', 'short', 'signup'), null);
  assert.equal(validateCustomerAuthInput('user@example.com', 'strongpass9', 'signup'), null);
});

import digitalLabHandler from '../../netlify/functions/digital-lab.ts';

test('Netlify Function serves health/status and rejects unauthenticated protected routes', async () => {
  const healthRes = await digitalLabHandler(
    new Request('https://example.netlify.app/.netlify/functions/digital-lab?route=/health')
  );
  assert.equal(healthRes.status, 200);
  const healthJson = (await healthRes.json()) as { ok: boolean; paymentEnabled: boolean };
  assert.equal(healthJson.ok, true);
  assert.equal(healthJson.paymentEnabled, false);

  const statusRes = await digitalLabHandler(
    new Request('https://example.netlify.app/.netlify/functions/digital-lab?route=/digital-lab/status')
  );
  assert.equal(statusRes.status, 200);
  const statusJson = (await statusRes.json()) as { bucketName: string; paymentEnabled: boolean };
  assert.equal(statusJson.bucketName, 'digital-lab-paid');
  assert.equal(statusJson.paymentEnabled, false);

  const unauthAccess = await digitalLabHandler(
    new Request('https://example.netlify.app/.netlify/functions/digital-lab?route=/digital-lab/my-access')
  );
  assert.equal(unauthAccess.status, 401);

  const unauthDownload = await digitalLabHandler(
    new Request('https://example.netlify.app/.netlify/functions/digital-lab?route=/digital-lab/download-url', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ itemId: 'guide-01' }),
    })
  );
  assert.equal(unauthDownload.status, 401);
});


