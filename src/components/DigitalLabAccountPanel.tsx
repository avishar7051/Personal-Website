import { useCallback, useEffect, useState, type FC, type FormEvent } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  CheckCircle2,
  Database,
  Download,
  FileText,
  Lock,
  LogOut,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { SUPABASE_PUBLIC_CONFIG } from '../config/supabasePublicConfig.ts';
import { getSupabaseClient } from '../lib/supabaseClient.ts';
import {
  isSafeSignedUrl,
  validateCustomerAuthInput,
  type DigitalLabCatalogItem,
  type DigitalLabVaultStatus,
} from '../utils/supabaseVaultLogic.ts';
import { ArrowIcon } from './BrandMark.tsx';

export const DigitalLabAccountPanel: FC = () => {
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authMessage, setAuthMessage] = useState<{
    tone: 'error' | 'success' | 'info';
    text: string;
  } | null>(null);

  const [session, setSession] = useState<Session | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);

  const [vaultStatus, setVaultStatus] = useState<DigitalLabVaultStatus | null>(null);
  const [catalog, setCatalog] = useState<DigitalLabCatalogItem[]>([]);
  const [schemaReady, setSchemaReady] = useState<boolean | null>(null);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  const [unlockedIds, setUnlockedIds] = useState<string[]>([]);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadFeedback, setDownloadFeedback] = useState<{
    itemId: string;
    signedUrl?: string;
    error?: string;
  } | null>(null);

  const loadVaultOverview = useCallback(async () => {
    setCatalogLoading(true);
    setCatalogError(null);
    try {
      const [statusRes, itemsRes] = await Promise.all([
        fetch('/api/digital-lab/status'),
        fetch('/api/digital-lab/vault-items'),
      ]);

      if (statusRes.ok) {
        const statusJson = (await statusRes.json()) as DigitalLabVaultStatus;
        setVaultStatus(statusJson);
      }

      if (itemsRes.ok) {
        const itemsJson = (await itemsRes.json()) as {
          schemaReady: boolean;
          items: DigitalLabCatalogItem[];
        };
        setSchemaReady(itemsJson.schemaReady);
        setCatalog(Array.isArray(itemsJson.items) ? itemsJson.items : []);
      } else {
        setCatalogError('Unable to reach the Digital Lab vault service right now.');
      }
    } catch {
      setCatalogError('Could not load Digital Lab vault status.');
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  const loadCustomerAccess = useCallback(async (accessToken: string | undefined) => {
    if (!accessToken) {
      setUnlockedIds([]);
      return;
    }
    try {
      const res = await fetch('/api/digital-lab/my-access', {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });
      if (!res.ok) {
        setUnlockedIds([]);
        return;
      }
      const data = (await res.json()) as { unlockedItemIds?: string[] };
      setUnlockedIds(Array.isArray(data.unlockedItemIds) ? data.unlockedItemIds : []);
    } catch {
      setUnlockedIds([]);
    }
  }, []);

  useEffect(() => {
    void loadVaultOverview();
  }, [loadVaultOverview]);

  useEffect(() => {
    const supabase = getSupabaseClient();
    let active = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        setSession(data.session ?? null);
        setSessionLoading(false);
        void loadCustomerAccess(data.session?.access_token);
      })
      .catch(() => {
        if (!active) return;
        setSession(null);
        setSessionLoading(false);
      });

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      setDownloadFeedback(null);
      void loadCustomerAccess(nextSession?.access_token);
    });

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, [loadCustomerAccess]);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validationError = validateCustomerAuthInput(email, password, authMode);
    if (validationError) {
      setAuthMessage({ tone: 'error', text: validationError });
      return;
    }

    setAuthBusy(true);
    setAuthMessage(null);
    const supabase = getSupabaseClient();
    const cleanEmail = email.trim();

    try {
      if (authMode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
        });
        if (error) {
          setAuthMessage({ tone: 'error', text: error.message });
          return;
        }
        if (data.session) {
          setSession(data.session);
          setPassword('');
          setAuthMessage({
            tone: 'success',
            text: 'Customer account created and signed in.',
          });
        } else {
          setPassword('');
          setAuthMessage({
            tone: 'info',
            text: 'Account created. Please verify your email inbox, then sign in here.',
          });
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) {
          setAuthMessage({ tone: 'error', text: error.message });
          return;
        }
        setSession(data.session);
        setPassword('');
        setAuthMessage({
          tone: 'success',
          text: 'Signed in. Your private Digital Lab library is synced.',
        });
      }
    } catch {
      setAuthMessage({
        tone: 'error',
        text: 'Authentication service could not be reached. Please try again.',
      });
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    const supabase = getSupabaseClient();
    await supabase.auth.signOut();
    setSession(null);
    setUnlockedIds([]);
    setDownloadFeedback(null);
    setAuthMessage({ tone: 'info', text: 'Signed out cleanly.' });
  };

  const handleRequestDownload = async (item: DigitalLabCatalogItem) => {
    if (!session?.access_token) {
      setAuthMessage({
        tone: 'error',
        text: 'Please sign in to your customer account before downloading.',
      });
      return;
    }

    setDownloadingId(item.id);
    setDownloadFeedback(null);

    try {
      const res = await fetch('/api/digital-lab/download-url', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ itemId: item.id }),
      });

      const data = (await res.json()) as {
        signedUrl?: string;
        error?: string;
      };

      if (!res.ok || !data.signedUrl) {
        setDownloadFeedback({
          itemId: item.id,
          error: data.error || 'Could not authorize download for this resource.',
        });
        return;
      }

      if (!isSafeSignedUrl(data.signedUrl, SUPABASE_PUBLIC_CONFIG.url)) {
        setDownloadFeedback({
          itemId: item.id,
          error: 'Download link verification failed.',
        });
        return;
      }

      const anchor = document.createElement('a');
      anchor.href = data.signedUrl;
      anchor.download = `${item.slug || item.id}.pdf`;
      anchor.rel = 'noreferrer';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();

      setDownloadFeedback({
        itemId: item.id,
        signedUrl: data.signedUrl,
      });
    } catch {
      setDownloadFeedback({
        itemId: item.id,
        error: 'Network error while generating your private download link.',
      });
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <section
      aria-labelledby="digital-lab-vault-heading"
      data-testid="digital-lab-account-panel"
      className="scroll-mt-24 space-y-8"
    >
      <div
        className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-5 border-b"
        style={{ borderColor: 'var(--line)' }}
      >
        <div>
          <div className="eyebrow label">Customer Accounts · Private PDF &amp; Course Vault</div>
          <h2
            id="digital-lab-vault-heading"
            className="h2"
            style={{ fontSize: 'clamp(32px, 4.4vw, 60px)' }}
          >
            Private <em>Library</em>
          </h2>
        </div>
        <p
          className="text-base leading-relaxed max-w-md m-0"
          style={{ color: 'var(--ink)', opacity: 0.86 }}
        >
          Sign in with your customer account to access paid PDF guides and courses stored privately. Payment checkout will be enabled in the next step.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Customer Authentication Card */}
        <div className="lg:col-span-5">
          <div
            className="card-paper space-y-5"
            style={{ borderColor: 'var(--deep)', background: 'var(--paper)' }}
          >
            <div
              className="flex items-center justify-between gap-3 pb-3 border-b"
              style={{ borderColor: 'var(--line)' }}
            >
              <span className="label inline-flex items-center gap-2" style={{ color: 'var(--red)' }}>
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                CUSTOMER PORTAL
              </span>
              <span
                className="font-mono text-xs uppercase tracking-wider px-2.5 py-1 rounded-full"
                style={{
                  background: session ? 'var(--deep)' : 'var(--cream)',
                  color: session ? 'var(--cream)' : 'var(--deep)',
                }}
              >
                {sessionLoading ? 'Checking...' : session ? 'Signed In' : 'Guest'}
              </span>
            </div>

            {session ? (
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <UserCheck
                    className="w-5 h-5 mt-0.5 flex-shrink-0"
                    style={{ color: 'var(--red)' }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <div className="label opacity-70" style={{ color: 'var(--deep)' }}>
                      Signed-in customer
                    </div>
                    <p
                      className="font-bold text-base truncate"
                      style={{ color: 'var(--deep)' }}
                    >
                      {session.user.email}
                    </p>
                  </div>
                </div>

                <dl
                  className="pt-3 border-t space-y-2 text-sm"
                  style={{ borderColor: 'var(--line)' }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <dt className="label opacity-70">Unlocked Resources</dt>
                    <dd className="font-mono font-semibold" style={{ color: 'var(--deep)' }}>
                      {unlockedIds.length}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="label opacity-70">Vault Storage</dt>
                    <dd className="font-mono text-xs" style={{ color: 'var(--red)' }}>
                      {vaultStatus?.privateStorageReady
                        ? 'Private Downloads Active'
                        : 'Pending Server Key'}
                    </dd>
                  </div>
                </dl>

                <button
                  type="button"
                  onClick={handleSignOut}
                  className="btn btn--ghost w-full justify-center"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  Sign Out
                </button>
              </div>
            ) : (
              <form onSubmit={handleAuthSubmit} className="space-y-4" noValidate>
                <div
                  className="grid grid-cols-2 gap-2 p-1 rounded border"
                  style={{ borderColor: 'var(--line)', background: 'var(--cream)' }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('signin');
                      setAuthMessage(null);
                    }}
                    className="py-2 px-3 rounded font-mono text-xs uppercase tracking-wider transition-colors"
                    style={{
                      background: authMode === 'signin' ? 'var(--deep)' : 'transparent',
                      color: authMode === 'signin' ? 'var(--cream)' : 'var(--deep)',
                    }}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('signup');
                      setAuthMessage(null);
                    }}
                    className="py-2 px-3 rounded font-mono text-xs uppercase tracking-wider transition-colors"
                    style={{
                      background: authMode === 'signup' ? 'var(--deep)' : 'transparent',
                      color: authMode === 'signup' ? 'var(--cream)' : 'var(--deep)',
                    }}
                  >
                    Create Account
                  </button>
                </div>

                <div>
                  <label
                    htmlFor="dl-customer-email"
                    className="label block mb-1.5"
                    style={{ color: 'var(--deep)' }}
                  >
                    Customer Email
                  </label>
                  <input
                    id="dl-customer-email"
                    type="email"
                    autoComplete="email"
                    className="editorial-input"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="dl-customer-password"
                    className="label block mb-1.5"
                    style={{ color: 'var(--deep)' }}
                  >
                    Password
                  </label>
                  <input
                    id="dl-customer-password"
                    type="password"
                    autoComplete={authMode === 'signup' ? 'new-password' : 'current-password'}
                    className="editorial-input"
                    placeholder={authMode === 'signup' ? 'Minimum 8 characters' : 'Your password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="btn w-full justify-between"
                  disabled={authBusy}
                >
                  <span>
                    {authBusy
                      ? 'Please wait...'
                      : authMode === 'signup'
                      ? 'Create Customer Account'
                      : 'Sign In to Vault'}
                  </span>
                  <ArrowIcon />
                </button>
              </form>
            )}

            {authMessage && (
              <p
                role="status"
                className="text-xs font-mono leading-relaxed pt-3 border-t"
                style={{
                  borderColor: 'var(--line)',
                  color: authMessage.tone === 'error' ? 'var(--red)' : 'var(--deep)',
                }}
              >
                {authMessage.text}
              </p>
            )}
          </div>
        </div>

        {/* Paid PDFs & Courses Catalog Readiness Panel */}
        <div className="lg:col-span-7 space-y-4">
          <div
            className="card-paper space-y-5"
            style={{ background: 'var(--cream-2)', borderColor: 'var(--deep)' }}
          >
            <div
              className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b"
              style={{ borderColor: 'var(--line)' }}
            >
              <span className="label inline-flex items-center gap-2" style={{ color: 'var(--red)' }}>
                <Database className="w-4 h-4" aria-hidden="true" />
                PAID PDFs &amp; COURSES VAULT
              </span>
              <span className="font-mono text-xs" style={{ color: 'var(--deep)', opacity: 0.8 }}>
                {vaultStatus?.paymentEnabled
                  ? 'Checkout Active'
                  : 'Payments Pending Setup'}
              </span>
            </div>

            {catalogLoading ? (
              <p className="text-sm font-mono py-2" style={{ color: 'var(--deep)' }}>
                Checking Supabase library catalog...
              </p>
            ) : catalogError ? (
              <p className="text-sm font-mono py-2" style={{ color: 'var(--red)' }}>
                {catalogError}
              </p>
            ) : catalog.length === 0 ? (
              <div className="space-y-4">
                <h3
                  className="font-extrabold text-2xl tracking-tight"
                  style={{ color: 'var(--deep)' }}
                >
                  Supabase Vault Ready for Paid PDFs &amp; Courses
                </h3>
                <p className="text-sm sm:text-base leading-relaxed" style={{ color: 'var(--ink)' }}>
                  Customer sign-in and private download verification are wired to your Supabase project. Once you share your PDF titles, prices, and Razorpay setup, paid guides will appear here automatically.
                </p>
                <div
                  className="p-4 border space-y-2 text-xs font-mono"
                  style={{ borderColor: 'var(--line)', background: 'var(--paper)', color: 'var(--deep)' }}
                >
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 flex-shrink-0" style={{ color: 'var(--red)' }} aria-hidden="true" />
                    <span>Customer Accounts · Sign-in and registration enabled</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 flex-shrink-0" style={{ color: 'var(--red)' }} aria-hidden="true" />
                    <span>
                      Paid Library:{' '}
                      {schemaReady
                        ? 'Catalog connected — awaiting first published guides'
                        : 'Ready for your PDFs, courses & pricing'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Lock className="w-4 h-4 flex-shrink-0" style={{ color: 'var(--red)' }} aria-hidden="true" />
                    <span>
                      Private File Delivery:{' '}
                      {vaultStatus?.privateStorageReady
                        ? 'Signed downloads active'
                        : 'Protected server delivery ready'}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {catalog.map((item) => {
                  const isUnlocked = unlockedIds.includes(item.id);
                  const isBusy = downloadingId === item.id;

                  return (
                    <article
                      key={item.id}
                      className="p-5 border space-y-3"
                      style={{
                        borderColor: isUnlocked ? 'var(--deep)' : 'var(--line)',
                        background: 'var(--paper)',
                      }}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="label" style={{ color: 'var(--red)' }}>
                          {item.category}
                        </span>
                        <span className="font-mono text-sm font-bold" style={{ color: 'var(--deep)' }}>
                          ₹{item.priceInr}
                        </span>
                      </div>

                      <h3 className="font-extrabold text-xl tracking-tight" style={{ color: 'var(--deep)' }}>
                        {item.title}
                      </h3>

                      {item.summary && (
                        <p className="text-sm leading-relaxed" style={{ color: 'var(--ink)', opacity: 0.9 }}>
                          {item.summary}
                        </p>
                      )}

                      {item.previewNotes && (
                        <p className="font-mono text-xs" style={{ color: 'var(--deep)', opacity: 0.78 }}>
                          {item.previewNotes}
                        </p>
                      )}

                      <div
                        className="pt-3 border-t flex flex-wrap items-center justify-between gap-3"
                        style={{ borderColor: 'var(--line)' }}
                      >
                        {isUnlocked ? (
                          <button
                            type="button"
                            onClick={() => handleRequestDownload(item)}
                            disabled={isBusy}
                            className="btn"
                          >
                            <Download className="w-4 h-4" aria-hidden="true" />
                            {isBusy ? 'Preparing Link...' : 'Download Private PDF'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled
                            className="btn btn--ghost opacity-70 cursor-not-allowed"
                          >
                            <Lock className="w-4 h-4" aria-hidden="true" />
                            Checkout Coming Soon (Razorpay Next)
                          </button>
                        )}
                      </div>

                      {downloadFeedback?.itemId === item.id && downloadFeedback.error && (
                        <p className="font-mono text-xs" style={{ color: 'var(--red)' }}>
                          {downloadFeedback.error}
                        </p>
                      )}
                      {downloadFeedback?.itemId === item.id && downloadFeedback.signedUrl && (
                        <p className="font-mono text-xs" style={{ color: 'var(--deep)' }}>
                          Private link generated (valid 60s):{' '}
                          <a
                            href={downloadFeedback.signedUrl}
                            download={`${item.slug || item.id}.pdf`}
                            rel="noreferrer"
                            className="underline"
                            style={{ color: 'var(--red)' }}
                          >
                            Click here if download didn&apos;t start
                          </a>
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
