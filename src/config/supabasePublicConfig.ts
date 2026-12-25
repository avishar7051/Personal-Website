// Public browser-safe Supabase client configuration.
// Private secret keys (`SUPABASE_SECRET_KEY`) NEVER belong in client code and stay strictly server-side.
export const SUPABASE_PUBLIC_CONFIG = {
  url:
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_URL) ||
    'https://vgwiohgbwtgumatsqozt.supabase.co',
  publishableKey:
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY) ||
    'sb_publishable_m0ZAe24WwjmpFE_qVqpRYg_ujMwEPjN',
  bucketName: 'digital-lab-paid',
} as const;
