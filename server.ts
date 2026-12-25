import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import {
  buildEntitlementSet,
  isSafeSignedUrl,
  isValidVaultItemId,
  mapPublicCatalogRows,
  sanitizeStorageObjectPath,
  type EntitlementRow,
  type VaultItemRow,
} from './src/utils/supabaseVaultLogic.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const SUPABASE_URL =
  process.env.SUPABASE_URL ||
  process.env.VITE_SUPABASE_URL ||
  'https://vgwiohgbwtgumatsqozt.supabase.co';
const SUPABASE_PUBLISHABLE_KEY =
  process.env.SUPABASE_PUBLISHABLE_KEY ||
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_m0ZAe24WwjmpFE_qVqpRYg_ujMwEPjN';
// Secret key MUST come strictly from runtime environment variables (`Settings -> Secrets`).
const SUPABASE_SECRET_KEY = (process.env.SUPABASE_SECRET_KEY || '').trim();
const SUPABASE_STORAGE_BUCKET =
  (process.env.SUPABASE_STORAGE_BUCKET || 'digital-lab-paid').trim();

interface AuthenticatedRequest extends Request {
  authUser?: User;
  accessToken?: string;
}

function getSupabasePublicClient(): SupabaseClient {
  return createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

function getSupabaseUserScopedClient(token: string): SupabaseClient {
  return createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    global: {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

function getSupabaseAdminClient(): SupabaseClient | null {
  if (!SUPABASE_SECRET_KEY) return null;
  return createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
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

async function requireSupabaseUser(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in first.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token || token.length > 4096) {
    res.status(401).json({ error: 'Invalid authentication token.' });
    return;
  }

  try {
    const verifier = getSupabaseAdminClient() || getSupabasePublicClient();
    const { data, error } = await verifier.auth.getUser(token);
    if (error || !data?.user) {
      res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
      return;
    }

    req.authUser = data.user;
    req.accessToken = token;
    next();
  } catch {
    res.status(401).json({ error: 'Unable to verify customer session.' });
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      mode: 'supabase-ready-no-payments',
      paymentEnabled: false,
    });
  });

  app.get('/api/digital-lab/status', (_req: Request, res: Response) => {
    res.json({
      projectUrlConfigured: Boolean(SUPABASE_URL),
      privateStorageReady: Boolean(SUPABASE_SECRET_KEY),
      bucketName: SUPABASE_STORAGE_BUCKET,
      paymentEnabled: false,
    });
  });

  // Public catalog listing: returns safe display metadata ONLY (`storage_path` is never selected or returned).
  app.get('/api/digital-lab/vault-items', async (_req: Request, res: Response) => {
    try {
      const client = getSupabaseAdminClient() || getSupabasePublicClient();
      const { data, error } = await client
        .from('digital_lab_items')
        .select('id, slug, title, category, summary, price_inr, preview_notes, is_active, sort_order')
        .eq('is_active', true)
        .order('sort_order', { ascending: true });

      if (error) {
        if (isMissingSchemaError(error)) {
          res.json({ schemaReady: false, items: [] });
          return;
        }
        res.status(502).json({ error: 'Could not read catalog from Supabase.' });
        return;
      }

      const items = mapPublicCatalogRows((data || []) as VaultItemRow[]);
      res.json({ schemaReady: true, items });
    } catch {
      res.status(502).json({ error: 'Failed to connect to Supabase catalog.' });
    }
  });

  // Customer entitlement lookup: strictly bound to verified JWT `authUser.id`.
  app.get(
    '/api/digital-lab/my-access',
    requireSupabaseUser,
    async (req: AuthenticatedRequest, res: Response) => {
      const authUser = req.authUser;
      const token = req.accessToken;
      if (!authUser || !token) {
        res.status(401).json({ error: 'Authentication required.' });
        return;
      }

      try {
        const dbClient = getSupabaseAdminClient() || getSupabaseUserScopedClient(token);
        const { data, error } = await dbClient
          .from('digital_lab_entitlements')
          .select('item_id, status')
          .eq('user_id', authUser.id)
          .eq('status', 'active');

        if (error) {
          if (isMissingSchemaError(error)) {
            res.json({ schemaReady: false, unlockedItemIds: [] });
            return;
          }
          res.status(502).json({ error: 'Unable to check customer access records.' });
          return;
        }

        const unlocked = Array.from(
          buildEntitlementSet((data || []) as EntitlementRow[])
        );
        res.json({ schemaReady: true, unlockedItemIds: unlocked });
      } catch {
        res.status(502).json({ error: 'Failed to verify customer entitlements.' });
      }
    }
  );

  // Mints short-lived signed download URL ONLY after verifying customer JWT, active entitlement, and safe object path.
  app.post(
    '/api/digital-lab/download-url',
    requireSupabaseUser,
    async (req: AuthenticatedRequest, res: Response) => {
      const authUser = req.authUser;
      if (!authUser) {
        res.status(401).json({ error: 'Authentication required.' });
        return;
      }

      const itemId = req.body?.itemId;
      if (!isValidVaultItemId(itemId)) {
        res.status(400).json({ error: 'Invalid Digital Lab item identifier.' });
        return;
      }

      const admin = getSupabaseAdminClient();
      if (!admin) {
        res.status(503).json({
          error:
            'Private downloads require SUPABASE_SECRET_KEY to be configured in server secrets.',
        });
        return;
      }

      try {
        const { data: entitlement, error: entError } = await admin
          .from('digital_lab_entitlements')
          .select('item_id, status')
          .eq('user_id', authUser.id)
          .eq('item_id', itemId)
          .eq('status', 'active')
          .maybeSingle();

        if (entError) {
          if (isMissingSchemaError(entError)) {
            res.status(404).json({ error: 'Entitlement tables are not created yet.' });
            return;
          }
          res.status(502).json({ error: 'Could not verify purchase entitlement.' });
          return;
        }

        if (!entitlement) {
          res.status(403).json({
            error: 'Access denied. You do not own this Digital Lab resource yet.',
          });
          return;
        }

        const { data: item, error: itemError } = await admin
          .from('digital_lab_items')
          .select('id, storage_path, is_active')
          .eq('id', itemId)
          .eq('is_active', true)
          .maybeSingle();

        if (itemError || !item) {
          res.status(404).json({ error: 'Digital Lab item not found or inactive.' });
          return;
        }

        const safePath = sanitizeStorageObjectPath(item.storage_path);
        if (!safePath) {
          res.status(400).json({ error: 'Item storage path failed validation.' });
          return;
        }

        const { data: signedData, error: signError } = await admin.storage
          .from(SUPABASE_STORAGE_BUCKET)
          .createSignedUrl(safePath, 60);

        if (signError || !signedData?.signedUrl) {
          res.status(502).json({ error: 'Failed to generate private download link.' });
          return;
        }

        if (!isSafeSignedUrl(signedData.signedUrl, SUPABASE_URL)) {
          res.status(502).json({ error: 'Signed download URL failed origin verification.' });
          return;
        }

        res.json({
          signedUrl: signedData.signedUrl,
          expiresInSeconds: 60,
        });
      } catch {
        res.status(502).json({ error: 'Private storage request failed.' });
      }
    }
  );

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
