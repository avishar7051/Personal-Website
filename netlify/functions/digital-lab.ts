import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import {
  buildEntitlementSet,
  isSafeSignedUrl,
  isValidVaultItemId,
  mapPublicCatalogRows,
  sanitizeStorageObjectPath,
  type EntitlementRow,
  type VaultItemRow,
} from '../../src/utils/supabaseVaultLogic.ts';

function getConfig() {
  const supabaseUrl = (
    process.env.SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    'https://vgwiohgbwtgumatsqozt.supabase.co'
  ).trim();
  const publishableKey = (
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    'sb_publishable_m0ZAe24WwjmpFE_qVqpRYg_ujMwEPjN'
  ).trim();
  const secretKey = (process.env.SUPABASE_SECRET_KEY || '').trim();
  const bucketName = (process.env.SUPABASE_STORAGE_BUCKET || 'digital-lab-paid').trim();

  return { supabaseUrl, publishableKey, secretKey, bucketName };
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function createPublicClient(url: string, key: string): SupabaseClient {
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function createUserScopedClient(url: string, key: string, token: string): SupabaseClient {
  return createClient(url, key, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function createAdminClient(url: string, secretKey: string): SupabaseClient | null {
  if (!secretKey) return null;
  return createClient(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function isMissingSchemaError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  return (
    err.code === '42P01' ||
    err.code === 'PGRST205' ||
    (typeof err.message === 'string' &&
      (err.message.includes('does not exist') ||
        err.message.includes('Could not find the table')))
  );
}

async function authenticateBearer(
  req: Request,
  supabaseUrl: string,
  publishableKey: string,
  secretKey: string
): Promise<{ user: User; token: string } | Response> {
  const authHeader = req.headers.get('authorization') || '';
  if (!authHeader.startsWith('Bearer ')) {
    return jsonResponse({ error: 'Authentication required. Please sign in first.' }, 401);
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token || token.length > 4096) {
    return jsonResponse({ error: 'Invalid authentication token.' }, 401);
  }

  try {
    const verifier =
      createAdminClient(supabaseUrl, secretKey) ||
      createPublicClient(supabaseUrl, publishableKey);
    const { data, error } = await verifier.auth.getUser(token);
    if (error || !data?.user) {
      return jsonResponse(
        { error: 'Session expired or invalid. Please sign in again.' },
        401
      );
    }
    return { user: data.user, token };
  } catch {
    return jsonResponse({ error: 'Unable to verify customer session.' }, 401);
  }
}

export default async function digitalLabHandler(req: Request): Promise<Response> {
  const { supabaseUrl, publishableKey, secretKey, bucketName } = getConfig();
  const parsed = new URL(req.url);
  const routeParam = parsed.searchParams.get('route');
  const pathname = routeParam
    ? routeParam.startsWith('/api/')
      ? routeParam
      : `/api${routeParam.startsWith('/') ? routeParam : `/${routeParam}`}`
    : parsed.pathname;

  if (req.method === 'GET' && pathname === '/api/health') {
    return jsonResponse({
      ok: true,
      mode: 'supabase-ready-no-payments',
      paymentEnabled: false,
    });
  }

  if (req.method === 'GET' && pathname === '/api/digital-lab/status') {
    return jsonResponse({
      projectUrlConfigured: Boolean(supabaseUrl),
      privateStorageReady: Boolean(secretKey),
      bucketName,
      paymentEnabled: false,
    });
  }

  if (req.method === 'GET' && pathname === '/api/digital-lab/vault-items') {
    try {
      const client =
        createAdminClient(supabaseUrl, secretKey) ||
        createPublicClient(supabaseUrl, publishableKey);
      const { data, error } = await client
        .from('digital_lab_items')
        .select('id, slug, title, category, summary, price_inr, preview_notes, is_active, sort_order')
        .eq('is_active', true)
        .order('sort_order', { ascending: true });

      if (error) {
        if (isMissingSchemaError(error)) {
          return jsonResponse({ schemaReady: false, items: [] });
        }
        return jsonResponse({ error: 'Could not read catalog from Supabase.' }, 502);
      }

      const items = mapPublicCatalogRows((data || []) as VaultItemRow[]);
      return jsonResponse({ schemaReady: true, items });
    } catch {
      return jsonResponse({ error: 'Failed to connect to Supabase catalog.' }, 502);
    }
  }

  if (req.method === 'GET' && pathname === '/api/digital-lab/my-access') {
    const authResult = await authenticateBearer(req, supabaseUrl, publishableKey, secretKey);
    if (authResult instanceof Response) return authResult;

    try {
      const dbClient =
        createAdminClient(supabaseUrl, secretKey) ||
        createUserScopedClient(supabaseUrl, publishableKey, authResult.token);
      const { data, error } = await dbClient
        .from('digital_lab_entitlements')
        .select('item_id, status')
        .eq('user_id', authResult.user.id)
        .eq('status', 'active');

      if (error) {
        if (isMissingSchemaError(error)) {
          return jsonResponse({ schemaReady: false, unlockedItemIds: [] });
        }
        return jsonResponse({ error: 'Unable to check customer access records.' }, 502);
      }

      const unlockedItemIds = Array.from(
        buildEntitlementSet((data || []) as EntitlementRow[])
      );
      return jsonResponse({ schemaReady: true, unlockedItemIds });
    } catch {
      return jsonResponse({ error: 'Failed to verify customer entitlements.' }, 502);
    }
  }

  if (req.method === 'POST' && pathname === '/api/digital-lab/download-url') {
    const authResult = await authenticateBearer(req, supabaseUrl, publishableKey, secretKey);
    if (authResult instanceof Response) return authResult;

    let body: { itemId?: unknown } | null = null;
    try {
      body = (await req.json()) as { itemId?: unknown };
    } catch {
      return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
    }

    const itemId = body?.itemId;
    if (!isValidVaultItemId(itemId)) {
      return jsonResponse({ error: 'Invalid Digital Lab item identifier.' }, 400);
    }

    const admin = createAdminClient(supabaseUrl, secretKey);
    if (!admin) {
      return jsonResponse(
        {
          error:
            'Private downloads require SUPABASE_SECRET_KEY to be configured in server secrets.',
        },
        503
      );
    }

    try {
      const { data: entitlement, error: entError } = await admin
        .from('digital_lab_entitlements')
        .select('item_id, status')
        .eq('user_id', authResult.user.id)
        .eq('item_id', itemId)
        .eq('status', 'active')
        .maybeSingle();

      if (entError) {
        if (isMissingSchemaError(entError)) {
          return jsonResponse({ error: 'Entitlement tables are not created yet.' }, 404);
        }
        return jsonResponse({ error: 'Could not verify purchase entitlement.' }, 502);
      }

      if (!entitlement) {
        return jsonResponse(
          { error: 'Access denied. You do not own this Digital Lab resource yet.' },
          403
        );
      }

      const { data: item, error: itemError } = await admin
        .from('digital_lab_items')
        .select('id, storage_path, is_active')
        .eq('id', itemId)
        .eq('is_active', true)
        .maybeSingle();

      if (itemError || !item) {
        return jsonResponse({ error: 'Digital Lab item not found or inactive.' }, 404);
      }

      const safePath = sanitizeStorageObjectPath(item.storage_path);
      if (!safePath) {
        return jsonResponse({ error: 'Item storage path failed validation.' }, 400);
      }

      const { data: signedData, error: signError } = await admin.storage
        .from(bucketName)
        .createSignedUrl(safePath, 60);

      if (signError || !signedData?.signedUrl) {
        return jsonResponse({ error: 'Failed to generate private download link.' }, 502);
      }

      if (!isSafeSignedUrl(signedData.signedUrl, supabaseUrl)) {
        return jsonResponse({ error: 'Signed download URL failed origin verification.' }, 502);
      }

      return jsonResponse({
        signedUrl: signedData.signedUrl,
        expiresInSeconds: 60,
      });
    } catch {
      return jsonResponse({ error: 'Private storage request failed.' }, 502);
    }
  }

  return jsonResponse({ error: 'Not found.' }, 404);
}
