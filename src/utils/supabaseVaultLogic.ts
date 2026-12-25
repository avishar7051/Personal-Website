export interface DigitalLabCatalogItem {
  id: string;
  slug: string;
  title: string;
  category: string;
  summary: string;
  priceInr: number;
  previewNotes: string | null;
  sortOrder: number;
}

export interface DigitalLabVaultStatus {
  projectUrlConfigured: boolean;
  privateStorageReady: boolean;
  bucketName: string;
  paymentEnabled: boolean;
}

export interface VaultItemRow {
  id: string;
  slug: string;
  title: string;
  category: string | null;
  summary: string | null;
  price_inr: number | null;
  preview_notes: string | null;
  is_active?: boolean | null;
  sort_order: number | null;
}

export interface EntitlementRow {
  item_id: string;
  status: string;
}

const VALID_ITEM_ID_RE = /^[a-zA-Z0-9_-]{2,80}$/;
const SAFE_STORAGE_SEGMENT_RE = /^[a-zA-Z0-9._-]+$/;

/**
 * Validates a Digital Lab catalog item identifier before database or storage lookups.
 */
export function isValidVaultItemId(rawId: unknown): rawId is string {
  if (typeof rawId !== 'string') return false;
  const trimmed = rawId.trim();
  return trimmed === rawId && VALID_ITEM_ID_RE.test(trimmed);
}

/**
 * Sanitizes a Supabase Storage object path so path traversal, backslashes,
 * URL schemes, control bytes, or leading slashes are strictly rejected.
 */
export function sanitizeStorageObjectPath(rawPath: unknown): string | null {
  if (typeof rawPath !== 'string') return null;
  const trimmed = rawPath.trim();
  if (!trimmed || trimmed.length > 260) return null;
  if (trimmed.startsWith('/') || trimmed.includes('\\') || trimmed.includes('\0')) {
    return null;
  }
  if (/^[a-zA-Z]+:/.test(trimmed)) {
    return null;
  }

  const segments = trimmed.split('/');
  if (segments.some((seg) => !seg || seg === '.' || seg === '..' || !SAFE_STORAGE_SEGMENT_RE.test(seg))) {
    return null;
  }

  return segments.join('/');
}

/**
 * Verifies a signed download URL strictly uses HTTPS and matches the configured Supabase origin.
 */
export function isSafeSignedUrl(rawUrl: unknown, expectedOrigin: string): boolean {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
  try {
    const parsed = new URL(rawUrl);
    const expected = new URL(expectedOrigin);
    return (
      parsed.protocol === 'https:' &&
      parsed.origin === expected.origin &&
      parsed.pathname.includes('/storage/v1/')
    );
  } catch {
    return false;
  }
}

/**
 * Builds an active entitlement lookup set from Supabase entitlement rows.
 */
export function buildEntitlementSet(rows: ReadonlyArray<EntitlementRow>): Set<string> {
  const unlocked = new Set<string>();
  for (const row of rows) {
    if (
      row &&
      row.status === 'active' &&
      isValidVaultItemId(row.item_id)
    ) {
      unlocked.add(row.item_id);
    }
  }
  return unlocked;
}

/**
 * Maps safe public columns from Postgres `digital_lab_items` into UI-ready items
 * (never includes `storage_path` on public listings).
 */
export function mapPublicCatalogRows(rows: ReadonlyArray<VaultItemRow>): DigitalLabCatalogItem[] {
  return rows
    .filter((row) => row && isValidVaultItemId(row.id) && row.is_active !== false)
    .map((row) => ({
      id: row.id,
      slug: row.slug || row.id,
      title: row.title,
      category: row.category || 'Paid Resource',
      summary: row.summary || '',
      priceInr: typeof row.price_inr === 'number' && Number.isFinite(row.price_inr) ? Math.max(0, Math.round(row.price_inr)) : 0,
      previewNotes: row.preview_notes ?? null,
      sortOrder: typeof row.sort_order === 'number' ? row.sort_order : 0,
    }))
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

/**
 * Validates customer email/password form inputs before calling Supabase Auth.
 */
export function validateCustomerAuthInput(
  email: string,
  password: string,
  mode: 'signin' | 'signup'
): string | null {
  const trimmedEmail = email.trim();
  if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    return 'Please enter a valid email address.';
  }
  if (!password || password.length < (mode === 'signup' ? 8 : 6)) {
    return mode === 'signup'
      ? 'Password must be at least 8 characters long.'
      : 'Please enter your password (minimum 6 characters).';
  }
  return null;
}
